import Image from "next/image"
import Link from "next/link"
import { ArrowRight, MessagesSquare, ListChecks, UsersRound } from "lucide-react"
import { CurveBottom, Logo, Orbs } from "@/components/brand"
import { LangToggle } from "@/components/lang"
import { Picto } from "@/components/picto"
import { Reveal } from "@/components/motion"
import { SiteDock } from "@/components/site-dock"
import { Typewriter } from "@/components/ui/typewriter"
import { getDict } from "@/lib/lang"

const STEP_ICONS = [ListChecks, UsersRound, MessagesSquare]

export default async function Home() {
  const { t } = await getDict()
  const l = t.landing
  return (
    <div id="top" className="relative pb-32">
      {/* ---------- hero ---------- */}
      <section className="relative isolate flex min-h-[86cqh] flex-col bg-navy text-white">
        <Image src="/images/amphi.webp" alt="" fill priority className="-z-20 object-cover opacity-35" sizes="420px" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-navy/80 via-navy/55 to-navy" />
        <Orbs />

        <header className="relative z-10 flex items-center justify-between gap-2 px-5 pt-4">
          <Logo suffix="Ambassadors" />
          <LangToggle />
        </header>

        <div className="relative z-10 flex flex-1 flex-col justify-end px-6 pb-24">
          <Reveal>
            <p className="eyebrow">{l.eyebrow}</p>
          </Reveal>
          <Reveal delay={0.1}>
            <h1 className="display mt-4 min-h-[3lh] text-[2.6rem]">
              {l.title1} <em>{l.loves}</em>{" "}
              <Typewriter
                key={l.typed[0] + l.typed[2]}
                text={l.typed}
                speed={70}
                waitTime={1600}
                deleteSpeed={40}
                cursorChar="_"
                className="font-bold italic text-sky"
              />
            </h1>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="mt-5 text-white/75">{l.lead}</p>
          </Reveal>
          <Reveal delay={0.3}>
            <Link href="/quiz"
              className="group mt-8 flex items-center justify-between rounded-full bg-white py-2 pl-7 pr-2 font-medium text-navy shadow-xl shadow-sky/20 transition active:scale-[0.98]">
              {t.common.chat}
              <span className="grid size-11 place-items-center rounded-full bg-navy text-white transition group-hover:bg-sky">
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          </Reveal>
        </div>
        <CurveBottom className="h-12" />
      </section>

      {/* ---------- how it works ---------- */}
      <section id="how" className="scroll-mt-4 px-6 pt-6">
        <Reveal>
          <p className="eyebrow">{l.howEyebrow}</p>
          <h2 className="display mt-2 text-3xl">{l.howTitle[0]} <em>{l.howTitle[1]}</em> {l.howTitle[2]}</h2>
        </Reveal>
        <ol className="mt-6 divide-y divide-navy/10 border-y border-navy/10">
          {l.steps.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.1}>
              <li className="flex items-center gap-4 py-4">
                <Picto icon={STEP_ICONS[i]} className="size-12" />
                <div>
                  <p className="text-[0.65rem] font-semibold tabular-nums tracking-[0.14em] text-sky">0{i + 1}</p>
                  <h3 className="font-medium">{s.title}</h3>
                  <p className="text-sm text-navy/60">{s.text}</p>
                </div>
              </li>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* ---------- privacy note ---------- */}
      <Reveal className="px-6 pt-10">
        <Link href="/privacy" className="group flex items-center justify-between gap-4 rounded-3xl bg-mist/70 p-5 transition hover:bg-ice">
          <p className="text-sm text-navy/70">{l.privacy}</p>
          <ArrowRight className="size-4 shrink-0 text-navy/40 transition group-hover:translate-x-0.5 group-hover:text-sky" />
        </Link>
      </Reveal>

      <SiteDock />
    </div>
  )
}
