import type { Metadata } from "next"
import { GmailSimulation } from "@/components/gmail-simulation"

export const metadata: Metadata = { title: "Round 1 email" }

// The demo starts in the prospect's inbox: the campaign email leads to the platform (/platform).
export default function Home() {
  return <GmailSimulation />
}
