import type { Metadata } from "next"
import { Quiz } from "@/components/quiz"
import { hubspotDemoMode } from "@/lib/hubspot"

export const metadata: Metadata = { title: "Get matched" }

export default function QuizPage() {
  return <Quiz demo={hubspotDemoMode} />
}
