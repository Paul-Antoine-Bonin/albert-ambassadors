"use client"

import { AnimatePresence, motion } from "motion/react"
import { cloneElement, useCallback, useEffect, useId, useMemo, useState, useTransition } from "react"
import Link from "next/link"
import {
  ArrowLeft, ArrowRight, Award, BookOpen, Brain, Briefcase, Calculator, Check, ClipboardCheck, CodeXml, Coffee, Compass,
  GraduationCap, House, Loader2, Megaphone, Plane, Rocket, ShieldCheck, Sigma, Smile, TrendingUp, User, UserRound, Users, Wallet, X,
  type LucideIcon,
} from "lucide-react"
import { checkApplicant, submitQuiz, type QuizInput } from "@/app/actions"
import { Orbs } from "@/components/brand"
import { Picto } from "@/components/picto"
import { LangToggle, useLang } from "@/components/lang"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Textarea } from "@/components/ui/textarea"
import { label, type Dict, type Lang } from "@/lib/i18n"
import { CONCERNS, DOMAINS, MAX_PICKS } from "@/lib/options"
import { cn } from "@/lib/utils"

type Answers = QuizInput
type SingleKey = "role" | "program" | "language" | "gender" | "gender_pref"
type MultiKey = "domains" | "concerns"
type Option = { value: string; label: string; hint?: string }
type Step =
  | { id: SingleKey; part: string; kind: "choice"; title: string; subtitle?: string; options: Option[]; cols?: 2 }
  | { id: MultiKey; part: string; kind: "multi"; title: string; subtitle?: string; options: Option[] }
  | { id: "verify" | "details" | "final"; part: string; kind: "verify" | "details" | "final"; title: string; subtitle?: string }

const EMPTY: Answers = {
  role: "", first_name: "", last_name: "", program: "", domains: [], concerns: [], language: "",
  gender: "", gender_pref: "", phone: "", question: "", consent: false, age_ok: false, hubspot_token: "",
}

// Letter keys (A, B, C...) pick options from the keyboard.
const KEYS = "ABCDEFGH"

// Pictogram per option value (role, program, fields, topics, gender answers).
const ICONS: Record<string, LucideIcon> = {
  student: GraduationCap, parent: Users, Bachelor: BookOpen, Master: Award,
  Maths: Sigma, Finance: TrendingUp, "Data & AI": Brain, "Computer science": CodeXml, Entrepreneurship: Rocket,
  "Business & Strategy": Briefcase, Marketing: Megaphone, "Not sure yet": Compass,
  "Courses & workload": BookOpen, "Maths level": Calculator, "Internships & careers": Briefcase, "Studying abroad": Plane,
  "Campus life": Coffee, Housing: House, "Tuition & funding": Wallet, "Admissions process": ClipboardCheck,
  F: UserRound, M: User, X: Smile, any: Smile,
}
const LANG_TEXT: Record<string, string> = { French: "FR", English: "EN", Spanish: "ES", Italian: "IT" }

function buildSteps(a: Answers, q: Dict["quiz"], lang: Lang): Step[] {
  const parent = a.role === "parent"
  const P = q.parts
  const opts = (values: readonly string[]) => values.map((v) => ({ value: v, label: label(v, lang) }))
  const steps: Step[] = [
    {
      id: "role", part: P.you, kind: "choice", title: q.role.title,
      options: [
        { value: "student", label: q.role.student, hint: q.role.studentHint },
        { value: "parent", label: q.role.parent, hint: q.role.parentHint },
      ],
    },
    { id: "verify", part: P.you, kind: "verify", title: parent ? q.verify.titleParent : q.verify.title, subtitle: q.verify.subtitle },
    {
      id: "program", part: P.you, kind: "choice", cols: 2, title: parent ? q.program.titleParent : q.program.title,
      options: [
        { value: "Bachelor", label: "Bachelor", hint: q.program.bachelor },
        { value: "Master", label: "Master", hint: q.program.master },
      ],
    },
    {
      id: "domains", part: P.interests, kind: "multi", title: parent ? q.domains.titleParent : q.domains.title,
      subtitle: q.pick(MAX_PICKS), options: opts(DOMAINS),
    },
    { id: "concerns", part: P.interests, kind: "multi", title: q.concerns.title, subtitle: q.pick(MAX_PICKS), options: opts(CONCERNS) },
    {
      id: "language", part: P.interests, kind: "choice", cols: 2, title: q.language.title,
      // Each language in its own name, so a prospect always recognises theirs.
      options: [
        { value: "French", label: "Français" }, { value: "English", label: "English" },
        { value: "Spanish", label: "Español" }, { value: "Italian", label: "Italiano" },
      ],
    },
  ]
  if (!parent) {
    steps.push({
      id: "gender", part: P.match, kind: "choice", title: q.gender.title, subtitle: q.gender.subtitle,
      options: [{ value: "F", label: q.gender.F }, { value: "M", label: q.gender.M }, { value: "X", label: q.gender.X }],
    })
    if (a.gender === "F") {
      steps.push({
        id: "gender_pref", part: P.match, kind: "choice", title: q.pref.title,
        options: [{ value: "F", label: q.pref.F }, { value: "M", label: q.pref.M }, { value: "any", label: q.pref.any }],
      })
    }
  }
  steps.push(
    { id: "details", part: P.contact, kind: "details", title: q.details.title },
    { id: "final", part: P.contact, kind: "final", title: q.final.title, subtitle: q.final.subtitle },
  )
  return steps
}

const slide = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 40, filter: "blur(4px)" }),
  center: { opacity: 1, x: 0, filter: "blur(0px)" },
  exit: (dir: number) => ({ opacity: 0, x: dir * -40, filter: "blur(4px)" }),
}

export function Quiz({ demo = false }: { demo?: boolean }) {
  const [a, setA] = useState<Answers>(EMPTY)
  const [index, setIndex] = useState(0)
  const [dir, setDir] = useState(1)
  const [error, setError] = useState("")
  const [done, setDone] = useState(false)
  const [pending, startTransition] = useTransition()
  const [email, setEmail] = useState("")
  const [checking, startCheck] = useTransition()
  const { lang, t } = useLang()
  const q = t.quiz

  const steps = useMemo(() => buildSteps(a, q, lang), [a, q, lang])
  const step = steps[Math.min(index, steps.length - 1)]
  const parts = useMemo(() => [...new Set(steps.map((s) => s.part))], [steps])
  const partIndex = parts.indexOf(step.part)
  const progress = done ? 100 : Math.round((index / steps.length) * 100)

  const go = useCallback((delta: number) => {
    setError("")
    setDir(delta)
    setIndex((i) => Math.max(0, Math.min(i + delta, steps.length - 1)))
    document.getElementById("app-scroll")?.scrollTo({ top: 0 })
  }, [steps.length])

  const choose = useCallback((id: SingleKey, value: string) => {
    setA((prev) => {
      const next = { ...prev, [id]: value }
      // Changing an earlier answer can hide later questions; clear what no longer applies.
      if (id === "role" && value === "parent") Object.assign(next, { gender: "", gender_pref: "" })
      if (id === "gender" && value !== "F") next.gender_pref = ""
      return next
    })
    setTimeout(() => go(1), 260)
  }, [go])

  const toggle = useCallback((id: MultiKey, value: string) => {
    setError("")
    setA((prev) => {
      const list = prev[id]
      if (list.includes(value)) return { ...prev, [id]: list.filter((v) => v !== value) }
      if (list.length >= MAX_PICKS) return prev
      return { ...prev, [id]: [...list, value] }
    })
  }, [])

  // Letter keys (A, B, C...) pick (or toggle) an option.
  useEffect(() => {
    if ((step.kind !== "choice" && step.kind !== "multi") || done) return
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return
      const n = KEYS.indexOf(e.key.toUpperCase())
      if (n < 0 || n >= step.options.length) return
      const value = step.options[n].value
      if (step.kind === "choice") choose(step.id, value)
      else toggle(step.id, value)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [step, choose, toggle, done])

  function nextFromMulti(id: MultiKey) {
    if (!a[id].length) return setError(q.pickOne)
    go(1)
  }

  function verify() {
    setError("")
    startCheck(async () => {
      const r = await checkApplicant(email)
      if (!r.ok) return setError(r.error)
      // Names come from HubSpot; the applicant can still correct them on the next screens.
      setA((prev) => ({
        ...prev, hubspot_token: r.token,
        first_name: prev.role === "parent" ? prev.first_name : prev.first_name || r.firstName,
        last_name: prev.last_name || r.lastName,
      }))
      go(1)
    })
  }

  function nextFromDetails() {
    if (!a.first_name.trim() || !a.last_name.trim()) return setError(q.details.nameError)
    if (!/^\+\d{8,15}$/.test(a.phone.replace(/[\s.()-]/g, ""))) {
      return setError(q.details.phoneError)
    }
    go(1)
  }

  function submit() {
    if (!a.consent || !a.age_ok) return setError(q.final.boxes)
    startTransition(async () => {
      const r = await submitQuiz(a)
      if (r.ok) setDone(true)
      else setError(r.error)
    })
  }

  return (
    <div className="relative isolate flex min-h-[100cqh] flex-col bg-white">
      <div aria-hidden className="pointer-events-none absolute -right-40 top-1/3 -z-10 size-96 rounded-full bg-sky/10 blur-3xl animate-float" />

      {/* ---------- header ---------- */}
      <header className="sticky top-0 z-20 overflow-hidden bg-navy px-5 pb-4 pt-3 text-white">
        <Orbs className="opacity-60" />
        <div className="relative flex items-center justify-between">
          <button type="button" onClick={() => (index > 0 && !done ? go(-1) : null)} disabled={index === 0 || done}
            aria-label={q.prev}
            className="grid size-9 place-items-center rounded-full bg-white/10 transition hover:bg-white/20 disabled:opacity-0">
            <ArrowLeft className="size-4" />
          </button>
          <span className="text-xs tabular-nums text-white/60">
            {done ? q.complete : `${index + 1} / ${steps.length}`}
          </span>
          <div className="flex items-center gap-2">
            <LangToggle />
            <Link href="/platform" aria-label={q.close} className="grid size-9 place-items-center rounded-full bg-white/10 transition hover:bg-white/20">
              <X className="size-4" />
            </Link>
          </div>
        </div>
        <Progress value={progress}
          className="relative mt-4 h-1.5 bg-white/15 [&>[data-slot=progress-indicator]]:bg-gradient-to-r [&>[data-slot=progress-indicator]]:from-sky [&>[data-slot=progress-indicator]]:to-sky-soft [&>[data-slot=progress-indicator]]:duration-700" />
        <div className="relative mt-3 flex gap-2">
          {parts.map((p, i) => (
            <span key={p} className={cn("flex min-w-0 flex-1 items-center gap-1 text-[0.62rem] font-semibold uppercase tracking-[0.08em] transition-colors",
              done || i < partIndex ? "text-sky" : i === partIndex ? "text-white" : "text-white/35")}>
              {(done || i < partIndex) && <Check className="size-3 shrink-0" />}
              {p}
            </span>
          ))}
        </div>
      </header>

      {/* ---------- body ---------- */}
      <div className="flex flex-1 flex-col px-5 pb-8 pt-8">
        <AnimatePresence mode="wait" custom={dir}>
          {done ? (
            <Success key="done" first={a.first_name} q={q} />
          ) : (
            <motion.div key={step.id} custom={dir} variants={slide} initial="enter" animate="center" exit="exit"
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }} className="flex flex-1 flex-col">
              <p className="eyebrow">{step.part}</p>
              <h1 className="display mt-2 text-[2rem]">{step.title}</h1>
              {step.subtitle && <p className="mt-2 text-sm text-navy/55">{step.subtitle}</p>}

              <div className="mt-7 flex flex-1 flex-col">
                {step.kind === "choice" && (
                  <div className={cn("grid gap-3", step.cols === 2 && "grid-cols-2")}>
                    {step.options.map((o, i) => (
                      <Tile key={o.value} option={o} k={KEYS[i]} compact={step.cols === 2}
                        selected={a[step.id] === o.value} onSelect={() => choose(step.id, o.value)} />
                    ))}
                  </div>
                )}

                {step.kind === "multi" && (
                  <>
                    <div className="grid gap-2">
                      {step.options.map((o, i) => {
                        const selected = a[step.id].includes(o.value)
                        return (
                          <Tile key={o.value} option={o} k={KEYS[i]} multi selected={selected}
                            disabled={!selected && a[step.id].length >= MAX_PICKS}
                            onSelect={() => toggle(step.id, o.value)} />
                        )
                      })}
                    </div>
                    <Footer error={error}>
                      <NextButton onClick={() => nextFromMulti(step.id)} disabled={!a[step.id].length}>
                        {q.next}{a[step.id].length > 0 && <span className="text-white/60">· {a[step.id].length}/{MAX_PICKS}</span>}
                      </NextButton>
                    </Footer>
                  </>
                )}

                {step.kind === "verify" && (
                  <form className="flex flex-1 flex-col" onSubmit={(e) => { e.preventDefault(); verify() }}>
                    <Field label={q.verify.field}>
                      <Input type="email" inputMode="email" autoComplete="email" placeholder="name@example.com" value={email}
                        onChange={(e) => setEmail(e.target.value)} className="h-12 rounded-xl text-base" />
                    </Field>
                    <div className="mt-4 flex items-start gap-3 rounded-2xl bg-mist/60 p-4 text-[0.82rem] leading-relaxed text-navy/70">
                      <ShieldCheck className="mt-0.5 size-4 shrink-0 text-sky" />
                      <span>{q.verify.note}</span>
                    </div>
                    {demo && (
                      <p className="mt-3 rounded-xl border border-dashed border-navy/20 px-3 py-2 text-xs text-navy/60">
                        {q.verify.demo[0]} <button type="button" className="underline" onClick={() => setEmail("candidat@exemple.fr")}>candidat@exemple.fr</button> {q.verify.demo[1]}{" "}
                        <button type="button" className="underline" onClick={() => setEmail("prospect@exemple.fr")}>prospect@exemple.fr</button> {q.verify.demo[2]}
                      </p>
                    )}
                    <Footer error={error}>
                      <NextButton type="submit" disabled={checking || !email}>
                        {checking ? <><Loader2 className="size-4 animate-spin" /> {q.verify.checking}</> : q.verify.submit}
                      </NextButton>
                    </Footer>
                  </form>
                )}

                {step.kind === "details" && (
                  <form className="flex flex-1 flex-col" onSubmit={(e) => { e.preventDefault(); nextFromDetails() }}>
                    <div className="space-y-4">
                      <Field label={q.details.first}>
                        <Input autoComplete="given-name" maxLength={60} value={a.first_name}
                          onChange={(e) => setA((prev) => ({ ...prev, first_name: e.target.value }))} className="h-12 rounded-xl text-base" />
                      </Field>
                      <Field label={q.details.last}>
                        <Input autoComplete="family-name" maxLength={60} value={a.last_name}
                          onChange={(e) => setA((prev) => ({ ...prev, last_name: e.target.value }))} className="h-12 rounded-xl text-base" />
                      </Field>
                      <Field label={q.details.phone} hint={q.details.phoneHint}>
                        <Input type="tel" inputMode="tel" autoComplete="tel" placeholder={q.details.phonePlaceholder} value={a.phone}
                          onChange={(e) => setA((prev) => ({ ...prev, phone: e.target.value }))} className="h-12 rounded-xl text-base" />
                      </Field>
                    </div>
                    <Footer error={error}><NextButton type="submit">{q.next}</NextButton></Footer>
                  </form>
                )}

                {step.kind === "final" && (
                  <div className="flex flex-1 flex-col">
                    <Textarea aria-label={q.final.aria} rows={4} maxLength={500} value={a.question}
                      placeholder={q.final.placeholder}
                      onChange={(e) => setA((prev) => ({ ...prev, question: e.target.value }))} className="rounded-xl text-base" />
                    <div className="mt-5 space-y-4 rounded-2xl bg-mist/60 p-4">
                      <Consent checked={a.consent} onChange={(v) => setA((prev) => ({ ...prev, consent: v }))}>
                        {q.final.consent[0]}{" "}
                        <Link href="/privacy" target="_blank" className="underline underline-offset-2">{q.final.consent[1]}</Link>{q.final.consent[2]}
                      </Consent>
                      <Consent checked={a.age_ok} onChange={(v) => setA((prev) => ({ ...prev, age_ok: v }))}>
                        {q.final.age}
                      </Consent>
                    </div>
                    <Footer error={error}>
                      <NextButton onClick={submit} disabled={pending}>
                        {pending ? <><Loader2 className="size-4 animate-spin" /> {q.final.sending}</> : q.final.send}
                      </NextButton>
                    </Footer>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function Tile({ option, k, selected, onSelect, compact, multi, disabled }: {
  option: Option; k: string; selected: boolean; onSelect: () => void; compact?: boolean; multi?: boolean; disabled?: boolean
}) {
  return (
    <motion.button type="button" onClick={onSelect} whileTap={{ scale: 0.97 }} aria-pressed={selected}
      disabled={disabled}
      className={cn("group relative flex w-full rounded-2xl border text-left transition-colors duration-300 disabled:opacity-40",
        compact ? "min-h-24 flex-col justify-between gap-3 p-4" : "items-center gap-3.5 px-4 py-3.5",
        selected ? "border-navy bg-navy text-white shadow-lg shadow-navy/20" : "border-navy/10 bg-white hover:border-sky")}>
      <Picto icon={ICONS[option.value]} text={LANG_TEXT[option.value]} inverted={selected} className={multi ? "size-9" : undefined} />
      <span className="min-w-0 flex-1">
        <span className="block text-[0.95rem] font-medium leading-snug">{option.label}</span>
        {option.hint && <span className={cn("block text-xs", selected ? "text-white/70" : "text-navy/50")}>{option.hint}</span>}
      </span>
      <span aria-hidden className={cn("grid size-5 shrink-0 place-items-center rounded text-[0.62rem] font-semibold transition-colors duration-300",
        compact && "absolute right-3 top-3",
        selected ? "bg-sky text-white" : "text-navy/30 group-hover:text-sky")}>
        {multi && selected ? <Check className="size-3" strokeWidth={3} /> : k}
      </span>
    </motion.button>
  )
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactElement<{ id?: string }> }) {
  const id = useId()
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-sm font-medium text-navy">{label}</Label>
      {cloneElement(children, { id })}
      {hint && <p className="text-xs text-navy/50">{hint}</p>}
    </div>
  )
}

function Consent({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-[0.82rem] leading-relaxed text-navy/80">
      <Checkbox checked={checked} onCheckedChange={(v) => onChange(v === true)} className="mt-0.5 data-[state=checked]:border-navy data-[state=checked]:bg-navy" />
      <span>{children}</span>
    </label>
  )
}

function NextButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...props}
      className="group flex h-14 w-full items-center justify-center gap-2 rounded-full bg-navy font-medium text-white shadow-lg shadow-navy/20 transition active:scale-[0.98] enabled:hover:bg-sky disabled:opacity-40">
      {props.children}
      <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
    </button>
  )
}

// Pinned to the bottom of the screen area, like a native app's primary action.
function Footer({ error, children }: { error: string; children: React.ReactNode }) {
  return (
    <div className="mt-auto space-y-3 pt-6">
      <AnimatePresence>
        {error && (
          <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            {error}
          </motion.p>
        )}
      </AnimatePresence>
      {children}
    </div>
  )
}

function Success({ first, q }: { first: string; q: Dict["quiz"] }) {
  // Only shown after submission (client side), so reading window here is safe.
  const [embedded] = useState(() => typeof window !== "undefined" && window.self !== window.top)
  return (
    <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}
      className="flex flex-1 flex-col items-center justify-center text-center">
      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 14, delay: 0.1 }}
        className="grid size-24 place-items-center rounded-full bg-gradient-to-br from-sky to-navy text-white shadow-2xl shadow-sky/30">
        <Check className="size-10" strokeWidth={2.5} />
      </motion.div>
      <h1 className="display mt-8 text-4xl">{q.done.title} <em>{first}</em></h1>
      <p className="mt-4 text-navy/65">
        {q.done.text}
      </p>
      {embedded ? (
        // Inside the albertschool.com plugin: let the site close the window.
        <button type="button" onClick={() => window.parent.postMessage("albert-ambassadors:close", "*")}
          className="mt-10 rounded-full border border-navy/15 px-6 py-3 text-sm transition hover:bg-navy hover:text-white">
          {q.done.close}
        </button>
      ) : (
        <Link href="/platform" className="mt-10 rounded-full border border-navy/15 px-6 py-3 text-sm transition hover:bg-navy hover:text-white">
          {q.done.home}
        </Link>
      )}
    </motion.div>
  )
}
