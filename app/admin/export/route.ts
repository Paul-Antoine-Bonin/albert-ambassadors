import { exportRows } from "@/lib/db"
import { getSession } from "@/lib/session"

function csv(rows: Record<string, unknown>[]) {
  if (!rows.length) return ""
  const cell = (v: unknown) => {
    const s = String(v ?? "")
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return [Object.keys(rows[0]).join(","), ...rows.map((r) => Object.values(r).map(cell).join(","))].join("\n")
}

export async function GET() {
  if (!(await getSession()).admin) return new Response("Unauthorized", { status: 401 })
  return new Response("﻿" + csv(exportRows()), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ambassador-matches-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  })
}
