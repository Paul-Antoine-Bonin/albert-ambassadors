"use client"

// The "Round 1" admissions email. Structure modelled on the Bachelor of Science (Polytechnique)
// newsletter (header + visual + CTA, photo/text row, visual/text row, footer), with an
// Albert-specific look: logo circle motif, thin titles with bold italic accents, boarding-pass visual.
// Static on purpose.
import Image from "next/image"
import { AlbertLogo } from "@/components/albert-logo"
import { useLang } from "@/components/lang"
import { mailDict } from "@/lib/email-i18n"

const useMail = () => mailDict[useLang().lang].email
const C = { sky: "#2eaee0", soft: "#8fd3f0", navy: "#202448", ink: "#161833", deep: "#1b2a5c", mist: "#eaeff6" }
const body = { fontFamily: '"Work Sans Variable", Helvetica, Arial, sans-serif' }
const display = { fontFamily: '"IBM Plex Sans", Helvetica, Arial, sans-serif' }

function Pill({ children, onClick, tone = "light" }: { children: React.ReactNode; onClick: () => void; tone?: "light" | "outline" | "sky" }) {
  const styles = {
    light: "bg-white text-[#202448]",
    outline: "border border-white/50 text-white hover:bg-white hover:text-[#202448]",
    sky: "text-white",
  }[tone]
  return (
    <button type="button" onClick={onClick}
      className={`group flex w-full items-center justify-between rounded-full py-1.5 pl-5 pr-1.5 text-[13.5px] font-semibold transition-colors ${styles}`}
      style={tone === "sky" ? { background: C.sky } : undefined}>
      {children}
      <span className={`grid size-8 shrink-0 place-items-center rounded-full ${tone === "light" ? "bg-[#202448] text-white" : "bg-white text-[#202448]"}`}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      </span>
    </button>
  )
}

function Wordmark() {
  return <AlbertLogo className="h-[18px] w-auto text-white" />
}

// Recruiters around the photo: discs in each company's colour, cropped by the section edges,
// with the logo centred in the disc.
function Recruiters() {
  const disc = "absolute grid place-items-center rounded-full shadow-[0_12px_30px_-14px_rgb(32_36_72/0.4)]"
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 select-none overflow-hidden">
      {/* Google, top right: the multicolour G needs white */}
      <span className={`${disc} bg-white ring-1 ring-[#202448]/5`} style={{ width: 120, height: 120, right: -18, top: -18 }}>
        <svg viewBox="0 0 48 48" className="size-[42px]">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
      </span>
      {/* Meta, left of the photo */}
      <span className={disc} style={{ width: 112, height: 112, left: -20, top: 218, background: "#0467DF" }}>
        <svg viewBox="0 0 24 24" className="w-[48px]" fill="#fff"><path d="M6.915 4.03c-1.968 0-3.683 1.28-4.871 3.113C.704 9.208 0 11.883 0 14.449c0 .706.07 1.369.21 1.973a6.624 6.624 0 0 0 .265.86 5.297 5.297 0 0 0 .371.761c.696 1.159 1.818 1.927 3.593 1.927 1.497 0 2.633-.671 3.965-2.444.76-1.012 1.144-1.626 2.663-4.32l.756-1.339.186-.325c.061.1.121.196.183.3l2.152 3.595c.724 1.21 1.665 2.556 2.47 3.314 1.046.987 1.992 1.22 3.06 1.22 1.075 0 1.876-.355 2.455-.843a3.743 3.743 0 0 0 .81-.973c.542-.939.861-2.127.861-3.745 0-2.72-.681-5.357-2.084-7.45-1.282-1.912-2.957-2.93-4.716-2.93-1.047 0-2.088.467-3.053 1.308-.652.57-1.257 1.29-1.82 2.05-.69-.875-1.335-1.547-1.958-2.056-1.182-.966-2.315-1.303-3.454-1.303zm10.16 2.053c1.147 0 2.188.758 2.992 1.999 1.132 1.748 1.647 4.195 1.647 6.4 0 1.548-.368 2.9-1.839 2.9-.58 0-1.027-.23-1.664-1.004-.496-.601-1.343-1.878-2.832-4.358l-.617-1.028a44.908 44.908 0 0 0-1.255-1.98c.07-.109.141-.224.211-.327 1.12-1.667 2.118-2.602 3.358-2.602zm-10.201.553c1.265 0 2.058.791 2.675 1.446.307.327.737.871 1.234 1.579l-1.02 1.566c-.757 1.163-1.882 3.017-2.837 4.338-1.191 1.649-1.81 1.817-2.486 1.817-.524 0-1.038-.237-1.383-.794-.263-.426-.464-1.13-.464-2.046 0-2.221.63-4.535 1.66-6.088.454-.687.964-1.226 1.533-1.533a2.264 2.264 0 0 1 1.088-.285z" /></svg>
      </span>
      {/* Edmond de Rothschild, right of the photo */}
      <span className={disc} style={{ width: 124, height: 124, right: -22, top: 326, background: "#1c2d5a" }}>
        <Image src="/images/logo-edr-white.png" alt="" width={672} height={673} className="w-[70px]" />
      </span>
      {/* Société Générale, left, by the button */}
      <span className={disc} style={{ width: 100, height: 100, left: -16, bottom: 132, background: "#E9041E" }}>
        <span className="flex size-[38px] flex-col overflow-hidden ring-2 ring-white">
          <span className="h-[17px] bg-[#E9041E]" /><span className="h-1 bg-white" /><span className="h-[17px] bg-black" />
        </span>
      </span>
      {/* Generali, bottom */}
      <span className={disc} style={{ width: 130, height: 130, right: 44, bottom: -30, background: "#ac2c23" }}>
        <Image src="/images/logo-generali.png" alt="" width={376} height={305} className="w-[76px]" />
      </span>
    </div>
  )
}

// Boarding pass for "Round 1": the original visual of this email.
function BoardingPass() {
  const e = useMail()
  return (
    <div className="relative mx-auto w-full max-w-[300px] rotate-[-3deg]">
      <div className="absolute inset-0 translate-x-2 translate-y-3 rounded-[22px] bg-black/25 blur-md" aria-hidden />
      <div className="relative overflow-hidden rounded-[22px] bg-white" style={{ color: C.navy }}>
        {/* top band */}
        <div className="flex items-center justify-between px-5 py-3" style={{ background: C.navy }}>
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/70">{e.pass}</span>
          <span className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white" style={{ background: C.sky }}>ROUND 1</span>
        </div>
        {/* route */}
        <div className="flex items-end justify-between px-5 pb-3 pt-4">
          <div>
            <p className="text-[9.5px] uppercase tracking-[0.16em] text-[#202448]/50">{e.from}</p>
            <p className="text-[26px] leading-none" style={{ ...display, fontWeight: 700 }}>{e.fromCode}</p>
            <p className="text-[10px] text-[#202448]/60">{e.fromName}</p>
          </div>
          <div className="mb-3 flex flex-1 items-center gap-1 px-3" aria-hidden>
            <span className="h-px flex-1 border-t-2 border-dashed border-[#202448]/25" />
            <svg width="18" height="18" viewBox="0 0 24 24" fill={C.sky}><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" transform="rotate(90 12 12)" /></svg>
            <span className="h-px flex-1 border-t-2 border-dashed border-[#202448]/25" />
          </div>
          <div className="text-right">
            <p className="text-[9.5px] uppercase tracking-[0.16em] text-[#202448]/50">{e.to}</p>
            <p className="text-[26px] leading-none" style={{ ...display, fontWeight: 700, color: C.sky }}>ALB</p>
            <p className="text-[10px] text-[#202448]/60">{e.toName}</p>
          </div>
        </div>
        {/* details */}
        <div className="grid grid-cols-3 gap-2 px-5 pb-4">
          {e.details.map(([k, v]) => (
            <div key={k}>
              <p className="text-[9px] uppercase tracking-[0.14em] text-[#202448]/45">{k}</p>
              <p className="text-[13px] font-semibold">{v}</p>
            </div>
          ))}
        </div>
        {/* tear line with notches */}
        <div className="relative flex items-center px-4" aria-hidden>
          <span className="absolute -left-3 size-6 rounded-full" style={{ background: "#1e5fa3" }} />
          <span className="h-px w-full border-t-2 border-dashed border-[#202448]/15" />
          <span className="absolute -right-3 size-6 rounded-full" style={{ background: "#1e5fa3" }} />
        </div>
        {/* stub */}
        <div className="flex items-center justify-between px-5 py-3">
          <div>
            <p className="text-[9px] uppercase tracking-[0.14em] text-[#202448]/45">{e.closes}</p>
            <p className="text-[13px] font-semibold">{e.closesIn}</p>
          </div>
          <div className="flex h-8 items-end gap-[2px]" aria-hidden>
            {[3, 1, 2, 1, 3, 2, 1, 1, 3, 1, 2, 3, 1, 2, 1, 3].map((w, i) => (
              <span key={i} className="h-full" style={{ width: w, background: C.navy }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function ChatCard() {
  const e = useMail()
  return (
    <div className="space-y-2 rounded-[22px] border border-white/10 bg-white/[0.06] p-4">
      <p className="ml-auto w-fit max-w-[92%] rounded-2xl rounded-br-md bg-white px-3.5 py-2.5 text-[13px] leading-snug" style={{ color: C.navy }}>
        {e.q}
      </p>
      <div className="flex items-end gap-1.5">
        <span className="grid size-6 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white" style={{ background: C.sky }}>H</span>
        <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-md px-3.5 py-2.5 text-[13px] leading-snug text-white" style={{ background: "#2f8fd0" }}>
          {e.a}
        </p>
      </div>
      <p className="pl-8 text-[9.5px] text-white/45">Hugo · B2</p>
    </div>
  )
}

const SOCIAL = [
  <svg key="ig" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>,
  <svg key="tt" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M16.5 3h-2.6v12.1a2.6 2.6 0 1 1-2.2-2.57v-2.64a5.2 5.2 0 1 0 4.8 5.19V8.9a6.3 6.3 0 0 0 3.7 1.2V7.47A3.72 3.72 0 0 1 16.5 3z" /></svg>,
  <svg key="fb" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 21v-8h2.7l.4-3.1h-3.1V7.9c0-.9.25-1.5 1.55-1.5h1.65V3.6c-.3-.04-1.3-.13-2.45-.13-2.42 0-4.08 1.48-4.08 4.2v2.23H7.4V13h2.77v8h3.33z" /></svg>,
  <svg key="li" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM3 9.75h4v11.25H3V9.75zm7 0h3.83v1.54h.05c.53-.96 1.84-1.98 3.78-1.98 4.04 0 4.79 2.5 4.79 5.76V21h-4v-5.2c0-1.24-.02-2.84-1.83-2.84-1.83 0-2.11 1.35-2.11 2.75V21h-4V9.75z" /></svg>,
]

export function CampaignEmail({ onTalk, onLink }: { onTalk: () => void; onLink: (label: string) => void }) {
  const e = useMail()
  return (
    <div className="text-white" style={body}>
      {/* ================= header + round 1 ================= */}
      <section className="relative isolate overflow-hidden px-6 pb-9 pt-6"
        style={{ background: `linear-gradient(165deg, ${C.sky} 0%, #1f78bf 48%, ${C.deep} 100%)` }}>
        {/* the two schools' marks, cropped by the edges */}
        <svg aria-hidden viewBox="0 0 44 40" className="absolute -right-24 -top-20 -z-10 size-72 fill-white opacity-20">
          <circle cx="23.93" cy="20" r="20.07" />
          <circle cx="4.11" cy="18.83" r="4.11" />
        </svg>
        <Image aria-hidden src="/images/mines-mark-white.png" alt="" width={279} height={150}
          className="absolute -left-28 top-[46%] -z-10 h-40 w-64 object-contain opacity-[0.18]" />

        <div className="flex items-center gap-2.5">
          <Wordmark />
          <span className="text-[13px] font-light text-white/70">×</span>
          <Image src="/images/mines-psl-white.png" alt="Mines Paris - PSL" width={670} height={215} className="h-[26px] w-auto" />
        </div>

        <div className="mt-8">
          <h1 className="text-[34px] leading-[0.98] tracking-[-0.02em]" style={{ ...display, fontWeight: 200 }}>
            Bachelor<br /><b className="whitespace-nowrap font-bold italic">Business &amp; Data</b>
          </h1>
        </div>

        <div className="mt-8"><BoardingPass /></div>

        <h2 className="mt-9 text-center text-[13px] font-semibold uppercase tracking-[0.24em] text-white/80" style={body}>{e.round}</h2>
        <p className="text-center text-[64px] leading-none" style={{ ...display, fontWeight: 200 }}>
          #<b className="font-bold italic">1</b>
        </p>
        <p className="mx-auto mt-3 max-w-[280px] text-center text-[13.5px] leading-snug text-white/85">
          {e.open[0]}<b className="text-white">{e.open[1]}</b>{e.open[2]}
        </p>
        <div className="mt-6"><Pill tone="light" onClick={() => onLink(e.applyLink)}>{e.apply}</Pill></div>
      </section>

      {/* ================= photo + programme ================= */}
      <section className="relative isolate overflow-hidden px-5 pb-32 pt-10" style={{ background: C.mist, color: C.navy }}>
        <Recruiters />
        <h2 className="max-w-[230px] text-[26px] leading-[1.05] tracking-[-0.01em]" style={{ ...display, fontWeight: 200 }}>
          {e.oneDegree[0]}<b className="font-bold italic">{e.oneDegree[1]}</b>
        </h2>
        <p className="mt-2.5 max-w-[240px] text-[13px] leading-snug text-[#202448]/70">
          {e.lead}
        </p>
        {/* arch-shaped photo in a white mount */}
        <div className="mx-auto mt-6 w-[62%] rounded-t-[999px] rounded-b-[26px] bg-white p-1.5 shadow-[0_18px_40px_-18px_rgb(32_36_72/0.45)]">
          <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px] rounded-b-[21px]">
            <Image src="/images/campus-paris.webp" alt={e.photoAlt} fill className="object-cover object-[60%_center]" sizes="360px" />
          </div>
        </div>
        <div className="mt-6">
          <button type="button" onClick={() => onLink(e.programmeLink)}
            className="group flex w-full items-center justify-between rounded-full py-1.5 pl-5 pr-1.5 text-[13.5px] font-semibold text-white"
            style={{ background: C.navy }}>
            {e.programme}
            <span className="grid size-8 place-items-center rounded-full bg-white text-[#202448]">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </span>
          </button>
        </div>
      </section>

      {/* ================= talk to students ================= */}
      <section className="relative isolate overflow-hidden px-5 py-9" style={{ background: C.navy }}>
        <span aria-hidden className="absolute -bottom-24 -left-16 -z-10 size-56 rounded-full" style={{ background: `${C.sky}22` }} />
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: C.sky }}>{e.ambassadors}</p>
        <h2 className="mt-1.5 text-[28px] leading-[1.05] tracking-[-0.01em]" style={{ ...display, fontWeight: 200 }}>
          {e.talkTitle[0]}<b className="font-bold italic" style={{ color: C.sky }}>{e.talkTitle[1]}</b>
        </h2>
        <div className="mt-5"><ChatCard /></div>
        <div className="mt-6"><Pill tone="sky" onClick={onTalk}>{e.talk}</Pill></div>
      </section>

      {/* ================= footer ================= */}
      <footer className="px-6 pb-8 pt-7 text-center" style={{ background: C.ink }}>
        <div className="flex justify-center gap-2.5">
          {SOCIAL.map((icon) => (
            <span key={icon.key} className="grid size-9 place-items-center rounded-full border border-white/20 text-white/80">{icon}</span>
          ))}
        </div>
        <p className="mt-4 text-[11px] font-semibold leading-snug text-white/85">{e.campus}</p>
        <p className="mx-auto mt-3 max-w-[290px] text-[9.5px] leading-snug text-white/45">
          {e.why}{" "}
          <span className="underline">{e.prefs}</span> · <span className="underline">{e.unsubscribe}</span>
        </p>
      </footer>
    </div>
  )
}
