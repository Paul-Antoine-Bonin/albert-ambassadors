"use client"

import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { loginAdmin, loginAmbassador } from "@/app/actions"
import { useLang } from "@/components/lang"
import { cn } from "@/lib/utils"

type Account = { id: number; name: string; level: string; demo: boolean }

// Demo sign-in dressed as Google: a "Sign in with Google" button, then an account chooser.
// In production this is real Google SSO limited to Albert accounts.
export function SignIn({ ambassadors }: { ambassadors: Account[] }) {
  const { t } = useLang()
  const l = t.login
  const [who, setWho] = useState<"student" | "staff">("student")
  const [open, setOpen] = useState(false)

  return (
    <>
      <div className="mt-6 flex gap-1 rounded-xl bg-navy/[0.05] p-1">
        {(["student", "staff"] as const).map((k) => (
          <button key={k} type="button" onClick={() => setWho(k)} aria-pressed={who === k}
            className={cn("flex-1 rounded-lg py-2 text-[0.82rem] transition",
              who === k ? "bg-white font-medium shadow-sm shadow-navy/10" : "text-navy/55 hover:text-navy")}>
            {k === "student" ? l.student : l.staff}
          </button>
        ))}
      </div>
      <p className="mt-4 min-h-[2lh] text-[0.85rem] text-navy/60">{who === "student" ? l.studentText : l.staffText}</p>

      <button type="button" onClick={() => setOpen(true)}
        className="mt-5 flex h-11 w-full items-center justify-center gap-3 rounded-full border border-[#dadce0] bg-white text-[0.9rem] font-medium text-[#3c4043] shadow-sm transition hover:bg-[#f8f9fa]"
        style={{ fontFamily: "Roboto, sans-serif" }}>
        <GoogleG className="size-[18px]" /> {l.google}
      </button>
      <p className="mt-3 text-center text-[0.72rem] text-navy/45">{l.onlyAlbert}</p>

      <AnimatePresence>
        {open && (
          <motion.div key="sheet" className="fixed inset-0 z-50 flex items-end bg-black/40"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.div role="dialog" aria-label={l.chooser} onClick={(e) => e.stopPropagation()}
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="max-h-[80%] w-full overflow-y-auto rounded-t-3xl bg-white pb-8 pt-5 text-[#202124]"
              style={{ fontFamily: "Roboto, sans-serif" }}>
              <div className="flex flex-col items-center px-6 text-center">
                <GoogleG className="size-6" />
                <h2 className="mt-3 text-xl">{l.chooser}</h2>
                <p className="mt-1 text-sm text-[#5f6368]">{l.chooserSub}</p>
              </div>
              <ul className="mt-5 border-t border-[#e8eaed]">
                {who === "staff" ? (
                  <li>
                    <form action={loginAdmin}>
                      <Row name={l.staffAccount} sub="Albert School" />
                    </form>
                  </li>
                ) : (
                  ambassadors.map((a, i) => (
                    <li key={a.id}>
                      {i === 1 && <p className="bg-[#f8f9fa] px-6 py-1.5 text-[0.7rem] uppercase tracking-wider text-[#5f6368]">{l.others}</p>}
                      <form action={loginAmbassador}>
                        <input type="hidden" name="ambassador_id" value={a.id} />
                        <Row name={a.name} sub={[a.level, a.demo ? l.demoAccount : "Albert School"].filter(Boolean).join(" · ")} />
                      </form>
                    </li>
                  ))
                )}
              </ul>
              <p className="mt-4 px-6 text-center text-[0.7rem] text-[#5f6368]">{l.footnote}</p>
              <div className="mt-3 flex justify-center">
                <button type="button" onClick={() => setOpen(false)} className="rounded-full px-4 py-2 text-sm font-medium text-[#1a73e8] hover:bg-[#f1f6fe]">{l.cancel}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

const AVATAR = ["#1a73e8", "#e8710a", "#188038", "#a142f4", "#d93025", "#12b5cb"]

function Row({ name, sub }: { name: string; sub: string }) {
  const color = AVATAR[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % AVATAR.length]
  return (
    <button className="flex w-full items-center gap-3.5 border-b border-[#e8eaed] px-6 py-3 text-left transition hover:bg-[#f8f9fa]">
      <span className="grid size-8 shrink-0 place-items-center rounded-full text-sm text-white" style={{ background: color }}>{name[0]}</span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium">{name}</span>
        <span className="block truncate text-xs text-[#5f6368]">{sub}</span>
      </span>
    </button>
  )
}

function GoogleG({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}
