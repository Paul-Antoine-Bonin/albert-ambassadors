"use client"

import { createContext, useContext, useTransition } from "react"
import { useRouter } from "next/navigation"
import { ChevronDown } from "lucide-react"
import { setLang } from "@/app/actions"
import { dict, LANGS, type Lang } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const LangContext = createContext<Lang>("en")

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>
}

export function useLang() {
  const lang = useContext(LangContext)
  return { lang, t: dict[lang] }
}

// Language switch. Inside the phone screens it is a small menu ("ES ▾", a native select so phones
// show their own picker); in the demo side panel, where there is room, all four languages are pills.
export function LangToggle({ tone = "light", variant = "menu", className }: {
  tone?: "light" | "dark"; variant?: "menu" | "pills"; className?: string
}) {
  const { lang } = useLang()
  const router = useRouter()
  const [pending, start] = useTransition()
  const change = (l: Lang) => l !== lang && start(async () => { await setLang(l); router.refresh() })

  if (variant === "menu") {
    return (
      <label className={cn("relative inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-full py-1 pl-2.5 pr-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.08em]",
        tone === "light" ? "bg-white/10 text-white" : "bg-navy/5 text-navy", pending && "opacity-60", className)}>
        {lang}
        <ChevronDown className="size-3 opacity-70" aria-hidden />
        <select aria-label="Language" value={lang} disabled={pending}
          onChange={(e) => change(e.target.value as Lang)}
          className="absolute inset-0 cursor-pointer appearance-none opacity-0">
          {LANGS.map((l) => <option key={l} value={l}>{dict[l].common.langName}</option>)}
        </select>
      </label>
    )
  }

  return (
    <div role="group" aria-label="Language"
      className={cn("inline-flex rounded-full p-0.5 text-[0.65rem] font-semibold tracking-[0.08em]",
        tone === "light" ? "bg-white/10 text-white/60" : "bg-navy/5 text-navy/45", pending && "opacity-60", className)}>
      {LANGS.map((l) => (
        <button key={l} type="button" aria-pressed={l === lang} disabled={pending} title={dict[l].common.langName}
          onClick={() => change(l)}
          className={cn("rounded-full px-2 py-1 uppercase transition",
            l === lang && (tone === "light" ? "bg-white text-navy" : "bg-navy text-white"))}>
          {l}
        </button>
      ))}
    </div>
  )
}
