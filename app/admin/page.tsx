import type { Metadata } from "next"
import Link from "next/link"
import { Check, ChevronDown, Download, RefreshCw, ShieldCheck, Upload, X } from "lucide-react"
import {
  addAmbassador, deleteProspect, importAmbassadors, matchWaiting, reassignMatch, reviewProspect, setOutcome, toggleAmbassador,
} from "@/app/actions"
import { AppShell, Card, Pill, Tabs, Tag } from "@/components/app-shell"
import { ConfirmButton } from "@/components/confirm-button"
import * as store from "@/lib/db"
import { label, type Dict, type Lang } from "@/lib/i18n"
import { getDict } from "@/lib/lang"
import { LEVELS, OUTCOMES, split } from "@/lib/options"
import { requireAdmin } from "@/lib/session"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Admissions" }

const TAB_KEYS = ["todo", "suivi", "ambassadeurs"] as const
type Tab = (typeof TAB_KEYS)[number]
type T = Dict["admin"]

const stepOf = (status: string | null) => (status === "completed" ? 3 : status === "contacted" ? 2 : status === "assigned" ? 1 : 0)
const hoursAgo = (s: string) => (Date.now() - Date.parse(s.replace(" ", "T") + "Z")) / 36e5
const incomplete = (a: store.Ambassador) => a.gender === "X" || !a.domains

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  await requireAdmin()
  const { lang, t: all } = await getDict()
  const t = all.admin
  store.runReminderCheck()
  const sp = await searchParams
  const tab: Tab = (TAB_KEYS as readonly string[]).includes(String(sp.tab)) ? (sp.tab as Tab) : "todo"
  const msg = typeof sp.msg === "string" ? sp.msg : ""

  const pending = store.pendingProspects()
  const late = store.listMatches().filter((m) => m.status === "assigned" && m.age_hours > 48)
  const waiting = store.unmatchedApproved()
  const done = store.listMatches().filter((m) => m.status !== "assigned").length

  const tiles = [
    { tab: "todo", value: pending.length, label: t.tiles.pending, warn: false },
    { tab: "todo", value: late.length + waiting.length, label: t.tiles.late, warn: late.length + waiting.length > 0 },
    { tab: "suivi", value: done, label: t.tiles.done, warn: false },
  ]

  return (
    <AppShell user={all.login.staffAccount} signOutLabel={all.common.signOut} eyebrow={t.eyebrow}
      title={<>{t.title[0]} <em>{t.title[1]}</em></>}
      aside={
        <>
          <div className="grid grid-cols-3 divide-x divide-navy/[0.06] rounded-2xl border border-navy/[0.06] bg-white">
            {tiles.map((x) => (
              <Link key={x.label} href={`/admin?tab=${x.tab}`} className="px-3 py-2.5 transition hover:bg-mist/40">
                <p className={cn("font-heading text-[1.4rem] font-light leading-none tabular-nums", x.warn && "text-red-600")}>{x.value}</p>
                <p className="mt-1 text-[0.68rem] text-navy/50">{x.label}</p>
              </Link>
            ))}
          </div>
          <div className="mt-3">
            <Tabs base="/admin" current={tab} tabs={TAB_KEYS.map((k) => [k, t.tabs[k]] as const)} />
          </div>
        </>
      }>
      {msg && <p className="mb-3 rounded-xl bg-ice px-3.5 py-2.5 text-[0.8rem]">{msg}</p>}
      {tab === "todo" && <Todo pending={pending} late={late} waiting={waiting} t={t} lang={lang} />}
      {tab === "suivi" && <Suivi t={t} />}
      {tab === "ambassadeurs" && <Ambassadeurs t={t} />}
    </AppShell>
  )
}

const Hidden = ({ name, value }: { name: string; value: string | number }) => <input type="hidden" name={name} value={value} />
const Section = ({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) => (
  <section className="space-y-2">
    <h2 className="px-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-navy/45">
      {title}{count !== undefined && <span className="ml-1.5 text-navy/35">{count}</span>}
    </h2>
    {children}
  </section>
)
const Empty = ({ children }: { children: React.ReactNode }) => <Card className="text-[0.8rem] text-navy/55">{children}</Card>

// ---------------- À traiter ----------------
function Todo({ pending, late, waiting, t, lang }: { pending: store.Prospect[]; late: store.MatchRow[]; waiting: store.Prospect[]; t: T; lang: Lang }) {
  return (
    <div className="space-y-6">
      <Section title={t.newRequests} count={pending.length}>
        {pending.length === 0 && <Empty>{t.noRequests}</Empty>}
        {pending.map((p) => (
          <Card key={p.id}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-medium">{p.first_name} {p.last_name}{p.role === "parent" && <span className="ml-1.5 text-xs font-normal text-navy/45">parent</span>}</h3>
                <p className="text-[0.72rem] text-navy/45">{p.program} · {label(p.language, lang)} · {t.ago(hoursAgo(p.created_at))}</p>
              </div>
              {p.hubspot_id && <Pill tone="green"><ShieldCheck className="size-3" /> HubSpot</Pill>}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1">
              {[...split(p.domain), ...split(p.concern)].map((x) => <Tag key={x}>{label(x, lang)}</Tag>)}
            </div>
            {p.question && <p className="mt-3 border-l-2 border-sky pl-3 text-[0.82rem] text-navy/75">“{p.question}”</p>}
            <div className="mt-3.5 grid grid-cols-[1fr_auto] gap-2">
              <form action={reviewProspect}><Hidden name="id" value={p.id} /><Hidden name="status" value="approved" />
                <button className="flex w-full items-center justify-center gap-1.5 rounded-full bg-navy py-2 text-[0.8rem] font-medium text-white transition hover:bg-sky">
                  <Check className="size-3.5" /> {t.approve}
                </button>
              </form>
              <form action={reviewProspect}><Hidden name="id" value={p.id} /><Hidden name="status" value="rejected" />
                <button aria-label={t.reject(p.first_name)} title={t.reject(p.first_name)}
                  className="grid size-9 place-items-center rounded-full border border-navy/15 transition hover:border-red-300 hover:text-red-600">
                  <X className="size-3.5" />
                </button>
              </form>
            </div>
          </Card>
        ))}
      </Section>

      <Section title={t.followUp} count={late.length + waiting.length}>
        {late.length + waiting.length === 0 && <Empty>{t.noFollowUp}</Empty>}
        {late.map((m) => (
          <Card key={m.id}>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{m.first_name} {m.last_name}</p>
                <p className="truncate text-xs text-red-600">{t.silent(`${m.amb_first} ${m.amb_last}`, Math.round(m.age_hours))}</p>
              </div>
              <form action={reassignMatch}><Hidden name="match_id" value={m.id} />
                <button className="inline-flex items-center gap-1.5 rounded-full border border-navy/15 px-3 py-1.5 text-xs hover:bg-mist">
                  <RefreshCw className="size-3.5" /> {t.reassign}
                </button>
              </form>
            </div>
          </Card>
        ))}
        {waiting.length > 0 && (
          <Card>
            <p className="text-sm font-medium">{t.unmatched(waiting.length)}</p>
            <p className="mt-0.5 text-xs text-navy/55">{waiting.map((p) => p.first_name).join(", ")}. {t.unmatchedHint}</p>
            <form action={matchWaiting} className="mt-3">
              <button className="inline-flex items-center gap-1.5 rounded-full border border-navy/15 px-3 py-1.5 text-xs hover:bg-mist">
                <RefreshCw className="size-3.5" /> {t.rematch}
              </button>
            </form>
          </Card>
        )}
      </Section>
    </div>
  )
}

// ---------------- Suivi ----------------
function Suivi({ t }: { t: T }) {
  const rows = store.listProspects().filter((p) => p.status !== "pending")
  const stats = store.statsByLevel()
  const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)} %` : "-")
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between px-1">
        <p className="text-xs text-navy/55">{t.trackingHint}</p>
        <a href="/admin/export" className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-navy hover:text-sky">
          <Download className="size-3.5" /> CSV
        </a>
      </div>

      {stats.length > 0 && (
        <Card className="!p-0 overflow-hidden">
          <table className="w-full text-center text-xs tabular-nums">
            <thead><tr className="text-[0.65rem] uppercase tracking-[0.1em] text-navy/45">
              <th className="py-2.5 pl-4 text-left font-medium">{t.level}</th><th className="px-1 font-medium">{t.matches}</th><th className="px-1 font-medium">{t.contactedCol}</th><th className="pr-4 pl-1 font-medium">{t.applied}</th>
            </tr></thead>
            <tbody className="divide-y divide-navy/5">
              {stats.map((r) => (
                <tr key={r.level || "?"}>
                  <td className="py-2.5 pl-4 text-left font-medium">{r.level || "?"}</td>
                  <td>{r.matches}</td><td>{pct(r.contacted, r.matches)}</td><td className="pr-4">{pct(r.applied, r.matches)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Section title={t.requests} count={rows.length}>
        {rows.length === 0 && <Empty>{t.noTracked}</Empty>}
        {rows.map((p) => {
          const step = p.status === "rejected" ? -1 : stepOf(p.match_status)
          return (
            <Card key={p.id}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{p.first_name} {p.last_name}</p>
                  <p className="truncate text-xs text-navy/50">
                    {p.status === "rejected" ? t.declined : p.amb_first ? t.with(`${p.amb_first} ${p.amb_last}`) : t.waitingAmb}
                  </p>
                </div>
                <form action={setOutcome} className="flex items-center gap-1"><Hidden name="id" value={p.id} />
                  <select name="outcome" defaultValue={p.outcome} aria-label={t.outcomeFor(`${p.first_name} ${p.last_name}`)}
                    className="h-8 rounded-lg border border-navy/15 bg-white px-1.5 text-xs outline-none focus:border-sky">
                    {OUTCOMES.map((o) => <option key={o} value={o}>{t.outcomes[o]}</option>)}
                  </select>
                  <button className="rounded-lg bg-mist px-2 py-1.5 text-[0.7rem] font-medium hover:bg-ice">OK</button>
                </form>
              </div>
              {step >= 0 && (
                <ol className="mt-3 flex items-center gap-1.5">
                  {t.steps.map((s, i) => (
                    <li key={s} className="flex flex-1 items-center gap-1.5">
                      <span className={cn("h-1 flex-1 rounded-full", i < step ? "bg-sky" : "bg-mist")} />
                      <span className={cn("whitespace-nowrap text-[0.65rem]", i < step ? "text-navy" : "text-navy/35")}>{s}</span>
                    </li>
                  ))}
                </ol>
              )}
              <form action={deleteProspect} className="mt-2 text-right"><Hidden name="id" value={p.id} />
                <ConfirmButton message={t.deleteConfirm} className="text-[0.7rem] text-navy/35 hover:text-red-600">{t.delete}</ConfirmButton>
              </form>
            </Card>
          )
        })}
      </Section>
    </div>
  )
}

// ---------------- Ambassadeurs ----------------
function Ambassadeurs({ t }: { t: T }) {
  const rows = store.listAmbassadors()
  const toCheck = rows.filter((a) => !a.level).length
  const incompleteCount = rows.filter(incomplete).length
  const input = "mt-1 h-10 w-full rounded-xl border border-navy/15 bg-white px-3 text-sm outline-none focus:border-sky"

  return (
    <div className="space-y-4">
      <p className="px-1 text-xs text-navy/55">
        <b className="font-medium text-navy">{t.count(rows.length)}</b> · {t.health(incompleteCount, toCheck)}
      </p>

      <details className="group rounded-2xl border border-navy/[0.06] bg-white">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-[0.82rem] font-medium">
          {t.addOrImport} <ChevronDown className="size-4 transition group-open:rotate-180" />
        </summary>
        <div className="space-y-5 border-t border-navy/5 p-4">
          <form action={addAmbassador} className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <label className="text-xs font-medium">{t.first}<input name="first_name" required className={input} /></label>
              <label className="text-xs font-medium">{t.last}<input name="last_name" required className={input} /></label>
            </div>
            <div className="grid grid-cols-[auto_1fr] gap-2.5">
              <label className="text-xs font-medium">{t.lvl}
                <select name="level" className={input}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></label>
              <label className="text-xs font-medium">{t.email}<input type="email" name="email" className={input} /></label>
            </div>
            <button className="h-10 w-full rounded-full bg-navy text-sm font-medium text-white transition hover:bg-sky">{t.add}</button>
          </form>
          <form action={importAmbassadors} className="space-y-2 border-t border-navy/5 pt-4">
            <p className="text-xs text-navy/60">{t.importHint}</p>
            <input type="file" name="file" accept=".csv,text/csv" required
              className="block w-full text-xs file:mr-3 file:rounded-full file:border-0 file:bg-mist file:px-3 file:py-2 file:text-xs file:font-medium" />
            <button className="inline-flex items-center gap-1.5 rounded-full border border-navy/15 px-3 py-1.5 text-xs hover:bg-mist">
              <Upload className="size-3.5" /> {t.import}
            </button>
          </form>
        </div>
      </details>

      <Card className="!p-0">
        <ul className="divide-y divide-navy/5">
          {rows.map((a) => (
            <li key={a.id} className={cn("flex items-center gap-3 px-4 py-2.5", !a.active && "opacity-45")}>
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-mist text-[0.7rem] font-semibold">{a.first_name[0]}{a.last_name[0]}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">{a.first_name} {a.last_name}</p>
                <p className="flex flex-wrap items-center gap-1 text-[0.7rem] text-navy/50">
                  {a.level ? a.level : <span className="text-amber-700">{t.checkLevel}</span>}
                  {incomplete(a) && <span className="text-navy/40">· {t.incomplete}</span>}
                  {a.total > 0 && <span>· {t.convs(a.total)}</span>}
                </p>
              </div>
              <form action={toggleAmbassador}><Hidden name="id" value={a.id} /><Hidden name="active" value={a.active ? 0 : 1} />
                <button className="rounded-full border border-navy/15 px-2.5 py-1 text-[0.7rem] hover:bg-mist">{a.active ? t.pause : t.activate}</button>
              </form>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
