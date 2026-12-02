import Link from "next/link"
import { logout } from "@/app/actions"
import { Logo } from "@/components/brand"
import { LangToggle } from "@/components/lang"
import { cn } from "@/lib/utils"

// Light app bar + short intro, shared by the ambassador and admissions dashboards.
export function AppShell({ user, signOutLabel, eyebrow, title, subtitle, children, aside }: {
  user: string; signOutLabel: string; eyebrow: string; title: React.ReactNode; subtitle?: React.ReactNode
  children: React.ReactNode; aside?: React.ReactNode
}) {
  const initials = user.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()
  return (
    <div className="min-h-[100cqh] bg-[#f5f7fb] text-[0.9rem]">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-navy/5 bg-white/90 px-4 backdrop-blur-md">
        <Logo tone="dark" suffix={eyebrow} className="[&_svg]:h-5" />
        <div className="flex items-center gap-2">
          <LangToggle tone="dark" />
          <form action={logout}>
            <button aria-label={`${signOutLabel} (${user})`} title={signOutLabel}
              className="grid size-8 place-items-center rounded-full bg-navy text-[0.65rem] font-semibold text-white transition hover:bg-sky">
              {initials}
            </button>
          </form>
        </div>
      </header>
      <div className="px-4 pb-4 pt-5">
        <h1 className="display text-[1.7rem]">{title}</h1>
        {subtitle && <p className="mt-1 text-[0.8rem] text-navy/55">{subtitle}</p>}
        {aside && <div className="mt-4">{aside}</div>}
      </div>
      <main className="px-4 pb-12">{children}</main>
    </div>
  )
}

// Segmented tabs driven by a ?tab= search param.
export function Tabs({ base, current, tabs }: { base: string; current: string; tabs: readonly (readonly [string, React.ReactNode])[] }) {
  return (
    <nav className="flex gap-1 rounded-xl bg-navy/[0.05] p-1">
      {tabs.map(([k, label]) => (
        <Link key={k} href={`${base}?tab=${k}`} aria-current={k === current ? "page" : undefined}
          className={cn("flex-1 rounded-lg py-1.5 text-center text-[0.8rem] transition",
            k === current ? "bg-white font-medium text-navy shadow-sm shadow-navy/10" : "text-navy/55 hover:text-navy")}>
          {label}
        </Link>
      ))}
    </nav>
  )
}

export function Card({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("rounded-2xl border border-navy/[0.06] bg-white p-4", className)}>{children}</div>
}

const PILL = {
  neutral: "bg-mist text-navy/70",
  blue: "bg-ice text-navy",
  green: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-700",
  red: "bg-red-50 text-red-700",
}
export function Pill({ tone = "neutral", children }: { tone?: keyof typeof PILL; children: React.ReactNode }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[0.68rem] font-medium ${PILL[tone]}`}>{children}</span>
}

export function Tag({ children }: { children: React.ReactNode }) {
  return <span className="rounded-md bg-mist/80 px-2 py-0.5 text-[0.7rem] text-navy/70">{children}</span>
}
