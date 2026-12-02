// Import of the ambassador list (CSV exported from the admissions spreadsheet).
// Columns: first_name, last_name, level, [email], [gender]. Header names are matched loosely
// ("Prénom"/"First name", "Nom"/"Last name", "Niveau"/"Level"), so a plain export works.
import "server-only"
import { all, log, run } from "./db"
import { LEVELS } from "./options"

const norm = (s: string) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "")

function tidyName(s: string) {
  const t = s.trim().replace(/\s+/g, " ")
  if (t !== t.toUpperCase() && t !== t.toLowerCase()) return t
  return t.split(/([ -])/).map((w) => (w === " " || w === "-" ? w : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())).join("")
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = [], cell = "", quoted = false
  const sep = (text.split("\n")[0].match(/;/g)?.length ?? 0) > (text.split("\n")[0].match(/,/g)?.length ?? 0) ? ";" : ","
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === sep) { row.push(cell); cell = "" }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++
      row.push(cell); cell = ""
      if (row.some((x) => x.trim())) rows.push(row)
      row = []
    } else cell += c
  }
  row.push(cell)
  if (row.some((x) => x.trim())) rows.push(row)
  return rows
}

const COLS: Record<string, string[]> = {
  first_name: ["firstname", "prenom", "first_name"],
  last_name: ["lastname", "nom", "last_name"],
  level: ["level", "niveau", "classe", "promo"],
  email: ["email", "mail", "emailalbert"],
  gender: ["gender", "genre", "sexe"],
}

export type ImportReport = { added: number; updated: number; skipped: number; toCheck: string[] }

export function importAmbassadorsCsv(text: string): ImportReport {
  const [header, ...lines] = parseCsv(text.replace(/^﻿/, ""))
  if (!header) return { added: 0, updated: 0, skipped: 0, toCheck: [] }
  const idx = Object.fromEntries(Object.entries(COLS).map(([k, names]) =>
    [k, header.findIndex((h) => names.includes(norm(h).replace(/_/g, "")) || names.includes(norm(h)))]))
  if (idx.first_name < 0 || idx.last_name < 0) throw new Error("Colonnes « Prénom » et « Nom » introuvables.")

  const existing = new Map(all<{ id: number; first_name: string; last_name: string }>(
    "SELECT id, first_name, last_name FROM ambassadors").map((a) => [norm(a.first_name + a.last_name), a.id]))
  const report: ImportReport = { added: 0, updated: 0, skipped: 0, toCheck: [] }

  for (const cells of lines) {
    const get = (k: string) => (idx[k] >= 0 ? (cells[idx[k]] ?? "").trim() : "")
    const first = tidyName(get("first_name")), last = tidyName(get("last_name"))
    if (!first || !last) { report.skipped++; continue }
    const rawLevel = get("level").toUpperCase()
    const level = (LEVELS as readonly string[]).includes(rawLevel) ? rawLevel : ""
    if (!level) report.toCheck.push(`${first} ${last}${rawLevel ? ` (${rawLevel})` : ""}`)
    const g = get("gender").toUpperCase()
    const gender = g.startsWith("F") ? "F" : g.startsWith("M") || g.startsWith("H") ? "M" : null
    const email = get("email").toLowerCase() || null
    const program = level.startsWith("M") ? "Master" : "Bachelor"

    const key = norm(first + last)
    const id = existing.get(key)
    if (id) {
      // Keep what ambassadors filled in themselves; only refresh admin-owned fields.
      run(`UPDATE ambassadors SET level = CASE WHEN ? != '' THEN ? ELSE level END,
        program = CASE WHEN ? != '' THEN ? ELSE program END,
        email = COALESCE(?, email), gender = COALESCE(?, gender) WHERE id = ?`,
        level, level, level, program, email, gender, id)
      report.updated++
    } else {
      const r = run(`INSERT INTO ambassadors (first_name, last_name, level, program, email, gender, languages)
        VALUES (?, ?, ?, ?, ?, ?, 'French')`, first, last, level, program, email, gender ?? "X")
      existing.set(key, Number(r.lastInsertRowid))
      report.added++
    }
  }
  log("ambassadors_imported", `${report.added} added, ${report.updated} updated, ${report.toCheck.length} level(s) to check`)
  return report
}
