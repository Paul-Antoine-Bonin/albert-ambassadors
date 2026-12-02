"use client"

import { useEffect, useRef } from "react"
import { usePathname } from "next/navigation"
import { BatteryFull, Signal, Wifi } from "lucide-react"
import { LangToggle, useLang } from "@/components/lang"
import { cn } from "@/lib/utils"

// Demo views. Plain links: /demo/* is a route handler that signs in, then redirects.
const VIEWS = [
  { href: "/demo/prospect", match: (p: string) => ["/", "/platform", "/quiz", "/privacy"].includes(p) },
  { href: "/demo/admin", match: (p: string) => p.startsWith("/admin") },
  { href: "/demo/student", match: (p: string) => p.startsWith("/ambassador") || p === "/login" },
]

// The whole app is shown inside a virtual iPhone on large screens.
// On a real phone (below 640px) the frame disappears and the app is full screen.
//
// The screen has a transform, so `position: fixed` children (the dock) stick to
// the phone screen instead of the browser window. Pages scroll inside `#app-scroll`,
// a size container: use `min-h-[100cqh]` for "full screen height".
// `bare`: the app is embedded as a plugin (iframe on albertschool.com), so no frame at all.
export function PhoneFrame({ children, bare = false }: { children: React.ReactNode; bare?: boolean }) {
  const pathname = usePathname()
  const { t } = useLang()
  const scroller = useRef<HTMLDivElement>(null)
  // Prospect pages have a navy header; Gmail, sign-in and the dashboards are light.
  const lightStatus = !["/platform", "/quiz", "/privacy"].includes(pathname)

  // The frame persists across navigations, so reset its scroll like a page load would.
  useEffect(() => {
    if (!window.location.hash) scroller.current?.scrollTo({ top: 0 })
  }, [pathname])

  if (bare) {
    return (
      <div id="app-scroll" ref={scroller} className="relative h-[100svh] overflow-y-auto overflow-x-hidden bg-white"
        style={{ containerType: "size", transform: "translateZ(0)" }}>
        {children}
      </div>
    )
  }

  return (
    <div className="relative isolate flex h-[100svh] items-center justify-center gap-16 overflow-clip bg-navy-deep p-6 max-sm:block max-sm:p-0">
      {/* backdrop */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-clip max-sm:hidden">
        <div className="absolute -left-40 -top-40 size-[40rem] rounded-full bg-sky/20 blur-3xl animate-float" />
        <div className="absolute -bottom-52 right-0 size-[36rem] rounded-full bg-navy blur-3xl animate-float-slow" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent,rgb(22_25_53/0.7))]" />
      </div>

      {/* demo switcher, desktop only: the three views in the order a request goes through them */}
      <aside className="hidden w-72 shrink-0 text-white lg:block">
        <div className="flex items-center justify-between">
          <p className="eyebrow">{t.demo.eyebrow}</p>
          <LangToggle variant="pills" />
        </div>
        <h1 className="display mt-4 text-5xl">Albert <em>Ambassadors</em></h1>
        <p className="mt-4 text-sm leading-relaxed text-white/60">{t.demo.intro}</p>
        <ol className="relative mt-10 space-y-2 text-sm">
          {VIEWS.map((v, i) => {
            const current = v.match(pathname)
            return (
              <li key={v.href}>
                <a href={v.href} aria-current={current ? "page" : undefined}
                  className={cn("flex items-center gap-4 rounded-2xl border p-4 transition",
                    current ? "border-sky bg-sky/15" : "border-white/10 bg-white/5 hover:border-white/30 hover:bg-white/10")}>
                  <span className={cn("font-heading text-2xl font-light tabular-nums", current ? "text-sky" : "text-white/40")}>0{i + 1}</span>
                  <span>
                    <span className="block font-medium">{t.demo.steps[i].title}</span>
                    <span className="block text-white/50">{t.demo.steps[i].hint}</span>
                  </span>
                </a>
              </li>
            )
          })}
        </ol>
      </aside>

      {/* device */}
      <div className="relative aspect-[414/868] h-[min(868px,calc(100svh-48px))] shrink-0 rounded-[3.6rem] bg-[#0b0d1a] p-3 shadow-[0_40px_120px_-20px_rgb(0_0_0/0.7)] ring-1 ring-white/15
        max-sm:aspect-auto max-sm:h-[100svh] max-sm:w-full max-sm:rounded-none max-sm:p-0 max-sm:shadow-none max-sm:ring-0">
        {/* side buttons */}
        <span aria-hidden className="absolute -left-[3px] top-[18%] h-8 w-[3px] rounded-l bg-[#1a1d30] max-sm:hidden" />
        <span aria-hidden className="absolute -left-[3px] top-[26%] h-14 w-[3px] rounded-l bg-[#1a1d30] max-sm:hidden" />
        <span aria-hidden className="absolute -left-[3px] top-[34%] h-14 w-[3px] rounded-l bg-[#1a1d30] max-sm:hidden" />
        <span aria-hidden className="absolute -right-[3px] top-[28%] h-20 w-[3px] rounded-r bg-[#1a1d30] max-sm:hidden" />

        <div className="relative flex h-full flex-col overflow-clip rounded-[2.75rem] bg-white max-sm:rounded-none"
          style={{ transform: "translateZ(0)" }}>
          {/* status bar + dynamic island */}
          <div className={cn("relative z-50 flex h-12 shrink-0 items-center justify-between px-8 pt-1 text-[0.8rem] font-semibold transition-colors duration-500 max-sm:hidden",
            lightStatus ? "bg-white text-[#1f1f1f]" : "bg-navy text-white")}>
            <span className="tabular-nums">9:41</span>
            <span aria-hidden className="absolute left-1/2 top-2.5 h-[30px] w-[110px] -translate-x-1/2 rounded-full bg-black" />
            <span className="flex items-center gap-1.5" aria-hidden>
              <Signal className="size-3.5" strokeWidth={2.5} />
              <Wifi className="size-3.5" strokeWidth={2.5} />
              <BatteryFull className="size-5" strokeWidth={2} />
            </span>
          </div>

          <div id="app-scroll" ref={scroller}
            className="relative flex-1 overflow-y-auto overflow-x-hidden overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            style={{ containerType: "size" }}>
            {children}
          </div>

          {/* home indicator */}
          <span aria-hidden className="pointer-events-none absolute bottom-2 left-1/2 z-50 h-[5px] w-32 -translate-x-1/2 rounded-full bg-navy/80 mix-blend-multiply max-sm:hidden" />
        </div>
      </div>
    </div>
  )
}
