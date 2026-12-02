import Link from "next/link"
import { cn } from "@/lib/utils"
import { AlbertLogo } from "@/components/albert-logo"

// Official Albert School logo (components/albert-logo.tsx), plus an optional product badge.
export function Logo({ tone = "light", className, suffix }: { tone?: "light" | "dark"; className?: string; suffix?: string }) {
  const ink = tone === "light" ? "text-white" : "text-navy"
  return (
    <Link href="/platform" className={cn("group inline-flex items-center gap-2.5", ink, className)} aria-label="Albert School Ambassadors, home">
      <AlbertLogo className="h-6 w-auto shrink-0 transition-opacity duration-300 group-hover:opacity-90" />
      {suffix && (
        <span className={cn("ml-0.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[0.55rem] font-medium uppercase tracking-[0.16em]",
          tone === "light" ? "border-white/30 text-white/80" : "border-navy/20 text-navy/70")}>
          {suffix}
        </span>
      )}
    </Link>
  )
}

// Soft blurred discs echoing the logo, drifting slowly in the background.
export function Orbs({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div className="absolute -right-32 top-10 size-[28rem] rounded-full bg-sky/30 blur-3xl animate-float" />
      <div className="absolute -left-40 bottom-0 size-[22rem] rounded-full bg-sky-soft/20 blur-3xl animate-float-slow" />
      <div className="absolute right-1/4 top-1/3 size-40 rounded-full bg-white/10 blur-2xl animate-float-slow" />
    </div>
  )
}

// Convex bottom edge used on the dark hero sections of albertschool.com.
export function CurveBottom({ className, fill = "#ffffff" }: { className?: string; fill?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 1440 120" preserveAspectRatio="none" className={cn("absolute inset-x-0 -bottom-px h-10 w-full", className)}>
      <path d="M0 120 L0 40 Q720 160 1440 40 L1440 120 Z" fill={fill} />
    </svg>
  )
}

export function CurveTop({ className, fill = "#ffffff" }: { className?: string; fill?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 1440 120" preserveAspectRatio="none" className={cn("absolute inset-x-0 -top-px h-10 w-full", className)}>
      <path d="M0 0 L0 80 Q720 -40 1440 80 L1440 0 Z" fill={fill} />
    </svg>
  )
}
