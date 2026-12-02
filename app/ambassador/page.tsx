import type { Metadata } from "next"
import Link from "next/link"
import { Check, Clock, MessageCircle } from "lucide-react"
import { markCompleted, markContacted, updateProfile } from "@/app/actions"
import { AppShell, Card, Pill, Tabs, Tag } from "@/components/app-shell"
import { ChipGroup } from "@/components/chip-group"
import { matchesForAmbassador, runReminderCheck, type Ambassador, type AmbassadorMatch } from "@/lib/db"
import { label, type Dict, type Lang } from "@/lib/i18n"
import { getDict } from "@/lib/lang"
import { CONCERNS, DOMAINS, LANGUAGES, split } from "@/lib/options"
import { requireAmbassador } from "@/lib/session"
import { waLink } from "@/lib/whatsapp"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "My prospects" }

const hoursSince = (sqlDate: string) => (Date.now() - Date.parse(sqlDate.replace(" ", "T") + "Z")) / 36e5

export default async function AmbassadorPage({ searchParams }: PageProps<"/ambassador">) {
  const amb = await requireAmbassador()
  const { lang, t } = await getDict()
  const a = t.amb
  runReminderCheck()
  const matches = matchesForAmbassador(amb.id)
  const sp = await searchParams
  const tab = sp.tab === "profile" ? "profile" : "prospects"
  const open = matches.filter((m) => m.status === "assigned").length
  const incomplete = amb.gender === "X" || !amb.domains

  return (
    <AppShell
      user={`${amb.first_name} ${amb.last_name}`}
      signOutLabel={t.common.signOut}
      eyebrow={a.eyebrow}
      title={<>{a.hi} <em>{amb.first_name}</em></>}
      subtitle={open ? a.waiting(open) : a.caughtUp}
      aside={<Tabs base="/ambassador" current={tab} tabs={[
        ["prospects", <>{a.tabs.prospects}{open > 0 && <span className="ml-1.5 rounded-full bg-sky px-1.5 text-[0.65rem] text-white">{open}</span>}</>],
        ["profile", <>{a.tabs.profile}{incomplete && <span className="ml-1.5 inline-block size-1.5 rounded-full bg-amber-500 align-middle" />}</>],
      ]} />}
    >
      {tab === "prospects" ? (
        <div className="space-y-3">
          {incomplete && (
            <Link href="/ambassador?tab=profile" className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[0.8rem] text-amber-900">
              {a.complete} <span aria-hidden>→</span>
            </Link>
          )}
          {matches.length === 0 && <Card className="text-[0.8rem] text-navy/55">{a.empty}</Card>}
          {matches.map((m) => <ProspectCard key={m.id} m={m} amb={amb} a={a} lang={lang} />)}
        </div>
      ) : (
        <Profile amb={amb} a={a} lang={lang} saved={!!sp.saved} />
      )}
    </AppShell>
  )
}

function ProspectCard({ m, amb, a, lang }: { m: AmbassadorMatch; amb: Ambassador; a: Dict["amb"]; lang: Lang }) {
  const age = hoursSince(m.matched_at)
  const late = m.status === "assigned" && age > 48
  const link = waLink(m, amb)
  return (
    <Card className={cn(late && "border-red-200")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-medium">
            {m.first_name} {m.last_name}
            {m.role === "parent" && <span className="ml-1.5 text-xs font-normal text-navy/45">{a.parent}</span>}
          </h2>
          <p className="text-[0.72rem] text-navy/45">{m.program} · {label(m.language, lang)}</p>
        </div>
        {m.status === "assigned" ? (
          <Pill tone={late ? "red" : age > 24 ? "amber" : "blue"}>
            <Clock className="size-3" /> {late ? a.overdue : a.left(Math.max(0, Math.round(48 - age)))}
          </Pill>
        ) : (
          <Pill tone={m.status === "completed" ? "green" : "blue"}>{m.status === "completed" ? a.done : a.contacted}</Pill>
        )}
      </div>
      <div className="mt-2.5 flex flex-wrap gap-1">
        {[...split(m.domain), ...split(m.concern)].map((x) => <Tag key={x}>{label(x, lang)}</Tag>)}
      </div>
      {m.question && <p className="mt-3 border-l-2 border-sky pl-3 text-[0.82rem] text-navy/75">“{m.question}”</p>}
      {m.status === "assigned" && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          {link && (
            <a href={link} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-wa py-2 text-[0.8rem] font-medium text-white transition hover:brightness-95">
              <MessageCircle className="size-3.5" /> {a.whatsapp}
            </a>
          )}
          <form action={markContacted} className={cn(!link && "col-span-2")}>
            <input type="hidden" name="match_id" value={m.id} />
            <button className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-navy/15 py-2 text-[0.8rem] transition hover:bg-navy hover:text-white">
              <Check className="size-3.5" /> {a.sent}
            </button>
          </form>
        </div>
      )}
      {m.status === "contacted" && (
        <form action={markCompleted} className="mt-4">
          <input type="hidden" name="match_id" value={m.id} />
          <button className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-navy/15 py-2 text-[0.8rem] transition hover:bg-navy hover:text-white">
            <Check className="size-3.5" /> {a.finished}
          </button>
        </form>
      )}
    </Card>
  )
}

function Profile({ amb, a, lang, saved }: { amb: Ambassador; a: Dict["amb"]; lang: Lang; saved: boolean }) {
  const opts = (values: readonly string[]) => values.map((v) => ({ value: v, label: label(v, lang) }))
  return (
    <Card>
      <p className="text-[0.72rem] text-navy/45">{amb.program}{amb.level ? ` · ${amb.level}` : ""}{amb.email ? ` · ${amb.email}` : ""}</p>
      {saved && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-[0.8rem] text-emerald-700">{a.saved}</p>}
      <form action={updateProfile} className="mt-4 space-y-5">
        <fieldset>
          <legend className="mb-2 text-[0.8rem] font-medium">{a.iam}</legend>
          <div className="flex flex-wrap gap-1.5">
            {(["F", "M", "X"] as const).map((v) => (
              <label key={v} className="cursor-pointer">
                <input type="radio" name="gender" value={v} defaultChecked={amb.gender === v} className="peer sr-only" />
                <span className="inline-block rounded-full border border-navy/15 px-3 py-1 text-[0.78rem] transition peer-checked:border-navy peer-checked:bg-navy peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-sky">{a.genders[v]}</span>
              </label>
            ))}
          </div>
          <p className="mt-1.5 text-[0.7rem] text-navy/45">{a.genderHint}</p>
        </fieldset>
        <ChipGroup name="domains" title={a.fields} options={opts(DOMAINS)} selected={split(amb.domains)} />
        <ChipGroup name="concerns" title={a.topics} options={opts(CONCERNS)} selected={split(amb.concerns)} />
        <ChipGroup name="languages" title={a.languages} options={opts(LANGUAGES)} selected={split(amb.languages)} />
        <label className="flex items-center justify-between gap-3 text-[0.8rem] font-medium">
          {a.cap}
          <input type="number" name="weekly_cap" min={0} max={10} defaultValue={amb.weekly_cap}
            className="h-9 w-16 rounded-lg border border-navy/15 px-2 text-center outline-none focus:border-sky" />
        </label>
        <label className="flex cursor-pointer items-center justify-between rounded-xl bg-mist/60 px-3.5 py-2.5 text-[0.8rem]">
          {a.available}
          <input type="checkbox" name="active" defaultChecked={!!amb.active} className="peer sr-only" />
          <span className="relative h-5 w-9 rounded-full bg-navy/20 transition after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-sky peer-checked:after:translate-x-4" />
        </label>
        <button className="w-full rounded-full bg-navy py-2.5 text-[0.85rem] font-medium text-white transition hover:bg-sky">{a.save}</button>
      </form>
    </Card>
  )
}
