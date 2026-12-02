"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import * as store from "@/lib/db"
import * as matching from "@/lib/matching"
import { readTicket, verifyApplicant } from "@/lib/hubspot"
import { importAmbassadorsCsv } from "@/lib/ambassador-import"
import { clearSession, requireAdmin, requireAmbassador, setSession } from "@/lib/session"
import { isLang, LANG_COOKIE } from "@/lib/i18n"
import { getDict } from "@/lib/lang"
import { CONCERNS, DOMAINS, LANGUAGES, LEVELS, MAX_PICKS, OUTCOMES, PROGRAMS } from "@/lib/options"

const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T | null = null) =>
  (allowed as readonly unknown[]).includes(v) ? (v as T) : fallback
const clean = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max)
const multi = (f: FormData, name: string, allowed: readonly string[]) =>
  f.getAll(name).map(String).filter((v) => allowed.includes(v)).join(",")
const num = (v: unknown) => Number(v) || 0
const cap = (v: unknown, d = 3) => Math.max(0, Math.min(10, v === null || v === "" ? d : num(v)))

// ---------- language ----------
export async function setLang(lang: string) {
  if (isLang(lang)) (await cookies()).set(LANG_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" })
}

// ---------- prospect ----------
export type QuizInput = {
  role: string; first_name: string; last_name: string; program: string; domains: string[]; concerns: string[]
  language: string; gender: string; gender_pref: string; phone: string; question: string
  consent: boolean; age_ok: boolean
  hubspot_token: string
}

// Step 1 of the quiz: is this applicant known to HubSpot at a credible stage?
export async function checkApplicant(email: string) {
  const r = await verifyApplicant(String(email ?? ""))
  if (r.ok) return { ok: true as const, token: r.token, firstName: r.firstName, lastName: r.lastName, demo: r.demo }
  const { t } = await getDict()
  return { ok: false as const, error: t.errors[r.reason], demo: r.demo }
}

export async function submitQuiz(input: QuizInput): Promise<{ ok: true } | { ok: false; error: string }> {
  const { t } = await getDict()
  const ticket = readTicket(input.hubspot_token)
  if (!ticket) return { ok: false, error: t.errors.expired }
  if (!input.consent || !input.age_ok) return { ok: false, error: t.errors.consent }
  const phone = clean(input.phone, 30).replace(/[\s.()-]/g, "")
  if (!/^\+\d{8,15}$/.test(phone)) return { ok: false, error: t.errors.phone }
  const role = pick(input.role, ["student", "parent"] as const)
  const first_name = clean(input.first_name, 60)
  const last_name = clean(input.last_name, 60)
  const program = pick(input.program, PROGRAMS)
  // Fields and topics are multi-select (up to MAX_PICKS each), stored as comma lists.
  const many = (v: unknown, allowed: readonly string[]) =>
    [...new Set(Array.isArray(v) ? v.map(String) : [])].filter((x) => allowed.includes(x)).slice(0, MAX_PICKS).join(",")
  const domain = many(input.domains, DOMAINS)
  const concern = many(input.concerns, CONCERNS)
  const language = pick(input.language, LANGUAGES)
  if (!role || !first_name || !last_name || !program || !domain || !concern || !language) {
    return { ok: false, error: t.errors.required }
  }
  const gender = role === "student" ? pick(input.gender, ["F", "M", "X"] as const, "X")! : "X"
  const gender_pref = gender === "F" ? pick(input.gender_pref, ["F", "M", "any"] as const, "any")! : "any"
  store.addProspect({
    first_name, last_name, role, program, domain, language, concern, gender, gender_pref,
    question: clean(input.question, 500), phone, hubspot_id: ticket.id, hubspot_stage: ticket.stage,
  })
  return { ok: true }
}

// ---------- sign in ----------
export async function loginAmbassador(f: FormData) {
  const amb = store.getAmbassador(num(f.get("ambassador_id")))
  if (!amb) redirect("/login")
  await setSession(`amb:${amb.id}`)
  redirect("/ambassador")
}

export async function loginAdmin() {
  await setSession("admin")
  redirect("/admin")
}

export async function logout() {
  await clearSession()
  redirect("/login")
}

// ---------- ambassador ----------
export async function markContacted(f: FormData) {
  const amb = await requireAmbassador()
  store.markContacted(num(f.get("match_id")), amb.id)
  revalidatePath("/ambassador")
}

export async function markCompleted(f: FormData) {
  const amb = await requireAmbassador()
  store.markCompleted(num(f.get("match_id")), amb.id)
  revalidatePath("/ambassador")
}

export async function updateProfile(f: FormData) {
  const amb = await requireAmbassador()
  store.updateAmbassadorProfile(amb.id, {
    gender: pick(f.get("gender"), ["F", "M", "X"] as const, amb.gender)!,
    domains: multi(f, "domains", DOMAINS),
    concerns: multi(f, "concerns", CONCERNS),
    languages: multi(f, "languages", LANGUAGES) || "French",
    weekly_cap: cap(f.get("weekly_cap"), 0),
    active: f.get("active") ? 1 : 0,
  })
  redirect("/ambassador?tab=profile&saved=1")
}

// ---------- admin ----------
// Tabs: "todo" (requests + follow-ups), "suivi" (all requests and outcomes), "ambassadeurs".
const back = (tab: string, msg = ""): never =>
  redirect(`/admin?tab=${tab}${msg ? `&msg=${encodeURIComponent(msg)}` : ""}`)
// Flash messages follow the admin's language.
const sayer = async () => (await getDict()).t.flash

export async function reviewProspect(f: FormData) {
  await requireAdmin()
  const say = await sayer()
  const id = num(f.get("id"))
  const status = pick(f.get("status"), ["approved", "rejected"] as const)
  const p = store.getProspect(id)
  if (!status || !p || p.status !== "pending") back("todo")
  store.reviewProspect(id, status!)
  if (status === "rejected") back("todo", say.declined(p!.first_name))
  const amb = matching.matchProspect(id)
  back("todo", amb
    ? say.matched(p!.first_name, `${amb.first_name} ${amb.last_name}`)
    : say.noStudent(p!.first_name))
}

export async function matchWaiting() {
  await requireAdmin()
  const say = await sayer()
  const n = matching.matchWaiting()
  back("todo", say.matchedMany(n))
}

export async function reassignMatch(f: FormData) {
  await requireAdmin()
  const say = await sayer()
  const amb = matching.reassign(num(f.get("match_id")))
  back("todo", amb
    ? say.reassigned(`${amb.first_name} ${amb.last_name}`)
    : say.noOther)
}

export async function setOutcome(f: FormData) {
  await requireAdmin()
  store.setOutcome(num(f.get("id")), pick(f.get("outcome"), OUTCOMES, "unknown")!)
  revalidatePath("/admin")
}

export async function deleteProspect(f: FormData) {
  await requireAdmin()
  store.deleteProspect(num(f.get("id")))
  back("suivi", (await sayer()).deleted)
}

export async function toggleAmbassador(f: FormData) {
  await requireAdmin()
  store.setAmbassadorActive(num(f.get("id")), f.get("active") === "1" ? 1 : 0)
  revalidatePath("/admin")
}

export async function addAmbassador(f: FormData) {
  await requireAdmin()
  const say = await sayer()
  const first_name = clean(f.get("first_name"), 60)
  const last_name = clean(f.get("last_name"), 60)
  const email = clean(f.get("email"), 120).toLowerCase() || null
  if (!first_name || !last_name) back("ambassadeurs", say.nameRequired)
  if (email && !email.includes("@")) back("ambassadeurs", say.badEmail)
  const level = pick(f.get("level"), LEVELS, "B1")!
  try {
    store.addAmbassador({
      first_name, last_name, email, level,
      gender: pick(f.get("gender"), ["F", "M", "X"] as const, "X")!,
      program: level.startsWith("M") ? "Master" : "Bachelor",
      domains: "", concerns: "", languages: "French", weekly_cap: 3,
    })
  } catch {
    back("ambassadeurs", say.emailTaken)
  }
  back("ambassadeurs", say.added(`${first_name} ${last_name}`))
}

export async function importAmbassadors(f: FormData) {
  await requireAdmin()
  const say = await sayer()
  const file = f.get("file")
  if (!(file instanceof File) || !file.size) back("ambassadeurs", say.chooseCsv)
  let msg: string
  try {
    const r = importAmbassadorsCsv(await (file as File).text())
    msg = say.imported(r.added, r.updated) + (r.toCheck.length ? say.toCheck(r.toCheck.join(", ")) : "")
  } catch (e) {
    msg = e instanceof Error ? e.message : say.importFailed
  }
  back("ambassadeurs", msg)
}
