"use client"

import { motion, useScroll, useTransform } from "motion/react"
import { useRef } from "react"

export function Reveal({ children, delay = 0, className, y = 28 }: {
  children: React.ReactNode; delay?: number; className?: string; y?: number
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

// Image that drifts slightly slower than the page while scrolling.
export function Parallax({ children, className, strength = 60 }: {
  children: React.ReactNode; className?: string; strength?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] })
  const y = useTransform(scrollYProgress, [0, 1], [-strength, strength])
  return (
    <div ref={ref} className={`relative overflow-hidden ${className ?? ""}`}>
      <motion.div style={{ y }} className="absolute -inset-y-20 inset-x-0">
        {children}
      </motion.div>
    </div>
  )
}
