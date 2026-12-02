"use client"

// Gmail (mobile) simulation, in the UI language: the campaign email lands in the inbox,
// the prospect opens it, and "Parler aux étudiants" opens the platform in an in-app browser.
// Senders other than Albert School are fictional.
import { AnimatePresence, motion } from "motion/react"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import {
  Archive, ArrowLeft, ChevronDown, CornerUpLeft, Forward, Lock, Mail, MailOpen, Menu, MoreVertical,
  Pencil, RotateCw, Star, Trash2, Video, X,
} from "lucide-react"
import { AlbertLogo } from "@/components/albert-logo"
import { CampaignEmail } from "@/components/campaign-email"
import { LangToggle, useLang } from "@/components/lang"
import { mailDict } from "@/lib/email-i18n"
import { cn } from "@/lib/utils"

const G = { text: "#1f1f1f", sub: "#444746", muted: "#5f6368", search: "#e9eef6", blue: "#0b57d0", nav: "#f3f6fc", fab: "#c2e7ff" }
const ROBOTO = { fontFamily: 'Roboto, "Google Sans", system-ui, sans-serif' }
const spring = { type: "spring", stiffness: 380, damping: 34 } as const

// Colours and read state of the other (fictional) messages, in the order of mailDict[lang].inbox.
const INBOX_STYLE = [
  { color: "#5e35b1", unread: true }, { color: "#e8710a", unread: false }, { color: "#188038", unread: true },
  { color: "#d93025", unread: false }, { color: "#1a73e8", unread: false }, { color: "#00897b", unread: false },
]
const FROM = "Albert School Admissions"

function Avatar({ letter, color, gradient, size = 40 }: { letter: string; color?: string; gradient?: boolean; size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-full font-medium text-white"
      style={{
        width: size, height: size, fontSize: size * 0.42,
        background: gradient ? "linear-gradient(135deg, #27c4d8, #2f6df6)" : color,
      }}>
      {letter}
    </span>
  )
}

export function GmailSimulation() {
  const router = useRouter()
  const { lang } = useLang()
  const { gmail: g, albert, inbox } = mailDict[lang]
  const ALBERT = { from: FROM, ...albert }
  const INBOX = inbox.map((m, i) => ({ ...m, ...INBOX_STYLE[i] }))
  const [arrived, setArrived] = useState(false)
  const [notif, setNotif] = useState(false)
  const [open, setOpen] = useState(false)
  const [read, setRead] = useState(false)
  const [browser, setBrowser] = useState(false)
  const [snack, setSnack] = useState("")
  const snackTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  // The email arrives shortly after the screen loads.
  useEffect(() => {
    const t1 = setTimeout(() => { setArrived(true); setNotif(true) }, 900)
    const t2 = setTimeout(() => setNotif(false), 6500)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [])

  useEffect(() => { router.prefetch("/platform") }, [router])

  function openMail() {
    setNotif(false)
    setOpen(true)
    setRead(true)
  }

  function toast(msg: string) {
    setSnack(msg)
    clearTimeout(snackTimer.current)
    snackTimer.current = setTimeout(() => setSnack(""), 2600)
  }

  function talk() {
    setBrowser(true)
    setTimeout(() => router.push("/platform"), 1500)
  }

  return (
    <div className="relative h-[100cqh] overflow-hidden bg-white" style={{ ...ROBOTO, color: G.text }}>
      {/* ================= inbox ================= */}
      <motion.div className="absolute inset-0 flex flex-col"
        animate={{ x: open ? "-25%" : 0, filter: open ? "brightness(0.92)" : "brightness(1)" }} transition={spring}>
        <div className="flex-1 overflow-y-auto [scrollbar-width:none]">
          {/* search bar */}
          <div className="sticky top-0 z-10 bg-white px-4 pb-2 pt-2">
            <div className="flex h-12 items-center gap-3 rounded-full px-4" style={{ background: G.search }}>
              <Menu className="size-5" style={{ color: G.sub }} />
              <span className="flex-1 text-[15px]" style={{ color: G.sub }}>{g.search}</span>
              <LangToggle tone="dark" />
              <Avatar letter="E" color="#7b1fa2" size={30} />
            </div>
          </div>
          <p className="px-4 pb-1 pt-3 text-[13px] font-medium" style={{ color: G.muted }}>{g.primary}</p>

          <ul>
            <AnimatePresence initial={false}>
              {arrived && (
                <motion.li key="albert" layout
                  initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
                  <motion.button type="button" onClick={openMail}
                    initial={{ backgroundColor: "#d3e3fd" }} animate={{ backgroundColor: "#ffffff" }}
                    transition={{ duration: 2.4, delay: 0.4 }} whileTap={{ backgroundColor: "#e9eef6" }}
                    className="relative flex w-full gap-3 px-4 py-3 text-left">
                    <Avatar letter="A" gradient />
                    <Row from={ALBERT.from} subject={ALBERT.subject} snippet={ALBERT.snippet} time={ALBERT.time} unread={!read} />
                    {!read && <TapHint />}
                  </motion.button>
                </motion.li>
              )}
              {INBOX.map((m) => (
                <motion.li key={m.from} layout transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
                  <button type="button" onClick={() => toast(g.onlyAlbert)}
                    className="flex w-full gap-3 px-4 py-3 text-left active:bg-[#e9eef6]">
                    <Avatar letter={m.from[0]} color={m.color} />
                    <Row {...m} />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <div className="h-36" />
        </div>

        {/* compose button */}
        <motion.button type="button" onClick={() => toast(g.composeOff)}
          initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3, ...spring }}
          className="absolute bottom-[84px] right-4 flex h-14 items-center gap-3 rounded-2xl px-5 text-[15px] font-medium shadow-md"
          style={{ background: G.fab, color: "#001d35" }}>
          <Pencil className="size-5" /> {g.compose}
        </motion.button>

        {/* bottom navigation */}
        <nav className="flex h-[68px] shrink-0 items-start justify-around pt-2" style={{ background: G.nav }}>
          <span className="flex flex-col items-center gap-1">
            <span className="relative grid h-8 w-16 place-items-center rounded-full bg-[#c2e7ff]">
              <Mail className="size-5" />
              <AnimatePresence>
                {arrived && !read && (
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                    className="absolute right-2 top-0 grid h-4 min-w-4 place-items-center rounded-full bg-[#b3261e] px-1 text-[10px] font-medium text-white">
                    3
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
            <span className="text-xs font-medium">{g.mail}</span>
          </span>
          <span className="flex flex-col items-center gap-1" style={{ color: G.sub }}>
            <span className="grid h-8 w-16 place-items-center"><Video className="size-5" /></span>
            <span className="text-xs">Meet</span>
          </span>
        </nav>
      </motion.div>

      {/* ================= message view ================= */}
      <AnimatePresence>
        {open && (
          <motion.div key="mail" className="absolute inset-0 z-20 flex flex-col bg-white shadow-[-12px_0_30px_rgb(0_0_0/0.08)]"
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={spring}>
            <div className="flex h-14 shrink-0 items-center gap-1 px-2">
              <IconBtn label={g.back} onClick={() => setOpen(false)}><ArrowLeft className="size-5" /></IconBtn>
              <span className="flex-1" />
              <IconBtn label={g.archive} onClick={() => toast(g.archived)}><Archive className="size-5" /></IconBtn>
              <IconBtn label={g.del} onClick={() => toast(g.deleted)}><Trash2 className="size-5" /></IconBtn>
              <IconBtn label={g.unread} onClick={() => { setRead(false); setOpen(false) }}><MailOpen className="size-5" /></IconBtn>
              <IconBtn label={g.more}><MoreVertical className="size-5" /></IconBtn>
            </div>

            <div className="flex-1 overflow-y-auto [scrollbar-width:none]">
              <motion.div className="px-4 pb-3 pt-1" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                <div className="flex items-start gap-3">
                  <h1 className="flex-1 text-[22px] leading-snug" style={ROBOTO}>
                    {ALBERT.subject}{" "}
                    <span className="inline-flex translate-y-[-2px] items-center gap-1 rounded bg-[#e9eef6] px-1.5 py-0.5 align-middle text-[11px]" style={{ color: G.sub }}>
                      {g.inbox} <X className="size-3" />
                    </span>
                  </h1>
                  <Star className="mt-1.5 size-5 shrink-0" style={{ color: G.muted }} />
                </div>
              </motion.div>

              <motion.div className="flex items-center gap-3 px-4 pb-4" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22 }}>
                <Avatar letter="A" gradient />
                <div className="min-w-0 flex-1">
                  <p className="flex items-baseline gap-2 text-[15px]">
                    <b className="truncate font-medium">{ALBERT.from}</b>
                    <span className="shrink-0 text-xs" style={{ color: G.muted }}>{ALBERT.time}</span>
                  </p>
                  <p className="flex items-center gap-0.5 text-[13px]" style={{ color: G.muted }}>{g.toMe} <ChevronDown className="size-3.5" /></p>
                </div>
                <IconBtn label={g.reply} onClick={() => toast(g.off(g.reply))}><CornerUpLeft className="size-5" /></IconBtn>
                <IconBtn label={g.moreShort}><MoreVertical className="size-5" /></IconBtn>
              </motion.div>

              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3, duration: 0.4 }}>
                <CampaignEmail onTalk={talk} onLink={(l) => toast(g.demoLink(l))} />
              </motion.div>

              <div className="flex gap-2 px-4 py-5">
                {[[CornerUpLeft, g.reply], [Forward, g.forward]].map(([Icon, label]) => {
                  const I = Icon as typeof Forward
                  return (
                    <button key={label as string} type="button" onClick={() => toast(g.off(label as string))}
                      className="flex h-10 flex-1 items-center justify-center gap-2 rounded-full border text-sm font-medium"
                      style={{ borderColor: "#c4c7c5", color: G.sub }}>
                      <I className="size-4" /> {label as string}
                    </button>
                  )
                })}
              </div>
              <div className="h-6" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= push notification ================= */}
      <AnimatePresence>
        {notif && (
          <motion.button key="notif" type="button" onClick={openMail}
            initial={{ y: -140, scale: 0.92, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: -140, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 24 }}
            className="absolute inset-x-2 top-2 z-40 flex gap-3 rounded-[22px] bg-white/80 p-3 text-left shadow-2xl shadow-black/20 backdrop-blur-xl"
            style={{ fontFamily: "-apple-system, BlinkMacSystemFont, system-ui, sans-serif" }}>
            <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-white shadow-sm">
              <Mail className="size-6 text-[#ea4335]" strokeWidth={2.2} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2 text-[13px]">
                <b className="truncate font-semibold">{ALBERT.from}</b>
                <span className="shrink-0 text-[#3c3c43]/60">{g.now}</span>
              </span>
              <span className="block text-[13px] font-semibold leading-snug">{ALBERT.subject}</span>
              <span className="line-clamp-2 text-[13px] leading-snug text-[#3c3c43]/80">{ALBERT.snippet}</span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* ================= in-app browser opening the platform ================= */}
      <AnimatePresence>
        {browser && (
          <motion.div key="browser" className="absolute inset-0 z-50 flex flex-col overflow-hidden rounded-t-2xl bg-[#202448]"
            initial={{ y: "100%" }} animate={{ y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 30 }}>
            <div className="shrink-0 bg-[#f2f2f7] px-3 pb-2 pt-2.5" style={{ fontFamily: "-apple-system, system-ui, sans-serif" }}>
              <div className="flex items-center gap-2 text-[15px]">
                <span className="font-semibold text-[#007aff]">OK</span>
                <span className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#e3e3e8] py-1.5 text-[13px] text-[#1c1c1e]">
                  <Lock className="size-3" /> ambassadors.albertschool.com
                </span>
                <RotateCw className="size-4 text-[#007aff]" />
              </div>
              <div className="mt-2 h-0.5 overflow-hidden rounded-full bg-black/5">
                <motion.div className="h-full bg-[#007aff]" initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ duration: 1.4, ease: "easeInOut" }} />
              </div>
            </div>
            <div className="relative flex flex-1 items-center justify-center">
              <motion.span className="absolute size-72 rounded-full bg-[#2eaee0]/30 blur-3xl"
                animate={{ scale: [0.8, 1.1, 0.9] }} transition={{ duration: 1.6, repeat: Infinity }} />
              <motion.div className="relative flex items-center gap-3 text-white"
                initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }}>
                <AlbertLogo className="h-8 w-auto" />
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= snackbar ================= */}
      <AnimatePresence>
        {snack && (
          <motion.div key={snack} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }}
            className="absolute inset-x-3 bottom-24 z-30 flex items-center justify-between gap-3 rounded-lg bg-[#313033] px-4 py-3.5 text-sm text-[#f4eff4] shadow-lg">
            {snack}
            <button type="button" onClick={() => setSnack("")} className="font-medium text-[#d0bcff]">OK</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Row({ from, subject, snippet, time, unread }: { from: string; subject: string; snippet: string; time: string; unread?: boolean }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="flex items-baseline justify-between gap-2">
        <span className={cn("truncate text-[15px]", unread ? "font-bold" : "font-normal")}>{from}</span>
        <span className={cn("shrink-0 text-xs", unread ? "font-bold" : "")} style={{ color: unread ? G.text : G.muted }}>{time}</span>
      </span>
      <span className="flex items-start gap-2">
        <span className="min-w-0 flex-1">
          <span className={cn("block truncate text-sm", unread ? "font-bold" : "")}>{subject}</span>
          <span className="block truncate text-sm" style={{ color: G.muted }}>{snippet}</span>
        </span>
        <Star className="mt-1 size-[18px] shrink-0" style={{ color: G.muted }} />
      </span>
    </span>
  )
}

// Pulsing finger hint so the person demoing knows where to tap.
function TapHint() {
  return (
    <motion.span aria-hidden className="pointer-events-none absolute right-12 top-1/2 -translate-y-1/2"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.6 }}>
      <motion.span className="block size-9 rounded-full border-2 border-[#0b57d0] bg-[#0b57d0]/15"
        animate={{ scale: [0.8, 1.3], opacity: [0.9, 0] }} transition={{ duration: 1.3, repeat: Infinity }} />
    </motion.span>
  )
}

function IconBtn({ label, onClick, children }: { label: string; onClick?: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} onClick={onClick}
      className="grid size-10 place-items-center rounded-full transition active:bg-black/10" style={{ color: G.sub }}>
      {children}
    </button>
  )
}
