import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

// Albert pictogram: the logo's sky disc and small dot behind a thin line icon,
// instead of the usual icon-in-a-filled-square.
export function Picto({ icon: Icon, text, inverted, className }: {
  icon?: LucideIcon; text?: string; inverted?: boolean; className?: string
}) {
  return (
    <span aria-hidden className={cn("relative block size-11 shrink-0", className)}>
      <span className={cn("absolute right-0 top-0 size-[72%] rounded-full bg-gradient-to-br transition-colors duration-300",
        inverted ? "from-sky to-sky/60" : "from-sky-soft/70 to-sky/45")} />
      <span className={cn("absolute left-[4%] top-[34%] size-[13%] rounded-full", inverted ? "bg-white" : "bg-navy")} />
      <span className={cn("absolute bottom-[2%] left-[12%] grid size-[62%] place-items-center", inverted ? "text-white" : "text-navy")}>
        {Icon ? <Icon className="size-full" strokeWidth={1.4} /> : <span className="font-heading text-[0.8rem] font-bold">{text}</span>}
      </span>
    </span>
  )
}
