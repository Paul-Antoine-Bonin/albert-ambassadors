import type { Metadata } from "next"
import { Clock, Database, Eye, Scale } from "lucide-react"
import { CurveBottom, Logo, Orbs } from "@/components/brand"
import { LangToggle } from "@/components/lang"
import { Picto } from "@/components/picto"
import { Reveal } from "@/components/motion"
import { SiteDock } from "@/components/site-dock"
import { getDict } from "@/lib/lang"
import { PHONE_RETENTION_DAYS } from "@/lib/options"

export const metadata: Metadata = { title: "Privacy" }

const ICONS = [Database, Clock, Eye, Scale]

export default async function PrivacyPage() {
  const { t } = await getDict()
  const p = t.privacy
  return (
    <div className="min-h-[100cqh] pb-32">
      <header className="relative isolate overflow-hidden bg-navy pb-16 text-white">
        <Orbs />
        <div className="relative flex items-center justify-between px-5 pt-3"><Logo suffix="Ambassadors" /><LangToggle /></div>
        <div className="relative px-5 pt-10">
          <p className="eyebrow">{p.eyebrow}</p>
          <h1 className="display mt-2 text-[2.4rem]">{p.title[0]} <em>{p.title[1]}</em></h1>
          <p className="mt-3 text-sm text-white/70">{p.controller}</p>
        </div>
        <CurveBottom />
      </header>
      <div className="mt-4 grid gap-4 px-4">
        {p.sections(PHONE_RETENTION_DAYS).map((s, i) => (
          <Reveal key={s.title} delay={i * 0.06}>
            <section className="flex gap-4 rounded-3xl border border-navy/10 p-5">
              <Picto icon={ICONS[i]} />
              <div>
                <h2 className="text-lg font-medium">{s.title}</h2>
                <ul className="mt-2 space-y-2 text-sm text-navy/70">
                  {s.items.map((t) => <li key={t}>{t}</li>)}
                </ul>
              </div>
            </section>
          </Reveal>
        ))}
      </div>
      <SiteDock />
    </div>
  )
}
