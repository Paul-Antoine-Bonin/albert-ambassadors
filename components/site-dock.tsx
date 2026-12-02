"use client"

import { House, MessageCircle, ShieldCheck } from "lucide-react"
import { useLang } from "@/components/lang"
import { AnimatedDock } from "@/components/ui/animated-dock"

// Floating navigation dock, pinned to the bottom of the phone screen.
// Prospect pages only: staff and students sign in from their own link (/login), which cannot be embedded.
export function SiteDock() {
  const { t } = useLang()
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-6 z-40 flex justify-center px-4">
      <AnimatedDock
        className="mx-0 gap-3 border-white/60 bg-white/75 px-3 shadow-xl shadow-navy/15 backdrop-blur-xl"
        items={[
          { link: "/platform", label: t.dock.home, Icon: <House size={20} /> },
          { link: "/quiz", label: t.common.chat, Icon: <MessageCircle size={20} /> },
          { link: "/privacy", label: t.dock.privacy, Icon: <ShieldCheck size={20} /> },
        ]}
      />
    </nav>
  )
}
