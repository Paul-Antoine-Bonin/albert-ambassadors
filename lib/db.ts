// Data layer. Everything that touches storage lives here, so swapping SQLite
// for Supabase/Postgres later only means rewriting this file.
import "server-only"
import { DatabaseSync, type SQLInputValue } from "node:sqlite"
import fs from "node:fs"
import path from "node:path"
import { PHONE_RETENTION_DAYS } from "./options"
import { seed, seedDemoAmbassador } from "./seed"

export type Ambassador = {
  id: number
  first_name: string
  last_name: string
  email: string | null // Albert email, filled in when Google SSO is set up
  gender: "F" | "M" | "X" // X = not specified yet (ambassador completes it on first sign-in)
  level: string // "" = to check (invalid level in the imported file)
  program: string
  domains: string
  languages: string
  concerns: string
  weekly_cap: number
  active: number
  created_at: string
  load_week: number
  total: number
}

export type Prospect = {
  id: number
  first_name: string
  last_name: string
  role: "student" | "parent"
  program: string
  domain: string // comma list, one or more DOMAINS
  language: string
  concern: string // comma list, one or more CONCERNS
  gender: "F" | "M" | "X"
  gender_pref: "F" | "M" | "any"
  question: string
  phone: string | null
  hubspot_id: string | null // HubSpot contact id of the verified applicant (email itself is not stored)
  hubspot_stage: string | null
  consent_at: string
  status: "pending" | "approved" | "rejected"
  outcome: string
  created_at: string
  reviewed_at: string | null
}

export type Match = {
  id: number
  prospect_id: number
  ambassador_id: number
  score: number
  status: "assigned" | "contacted" | "completed" | "reassigned"
  matched_at: string
  reminder_sent_at: string | null
  contacted_at: string | null
  completed_at: string | null
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS ambassadors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT UNIQUE,
  gender TEXT NOT NULL DEFAULT 'X' CHECK (gender IN ('F','M','X')),
  level TEXT NOT NULL DEFAULT '',
  program TEXT NOT NULL,
  domains TEXT NOT NULL DEFAULT '',
  languages TEXT NOT NULL DEFAULT 'French',
  concerns TEXT NOT NULL DEFAULT '',
  weekly_cap INTEGER NOT NULL DEFAULT 3,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS prospects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student','parent')),
  program TEXT NOT NULL,
  domain TEXT NOT NULL,
  language TEXT NOT NULL,
  concern TEXT NOT NULL,
  gender TEXT NOT NULL DEFAULT 'X',
  gender_pref TEXT NOT NULL DEFAULT 'any',
  question TEXT NOT NULL DEFAULT '',
  phone TEXT,
  hubspot_id TEXT,
  hubspot_stage TEXT,
  consent_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  outcome TEXT NOT NULL DEFAULT 'unknown',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  reviewed_at TEXT
);
CREATE TABLE IF NOT EXISTS matches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  prospect_id INTEGER NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  ambassador_id INTEGER NOT NULL REFERENCES ambassadors(id),
  score REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned','contacted','completed','reassigned')),
  matched_at TEXT NOT NULL DEFAULT (datetime('now')),
  reminder_sent_at TEXT,
  contacted_at TEXT,
  completed_at TEXT
);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL DEFAULT (datetime('now')),
  type TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT ''
);`

// One connection per process, kept across dev hot reloads.
const g = globalThis as unknown as { __albertDb?: DatabaseSync }
function conn(): DatabaseSync {
  if (!g.__albertDb) {
    // On Vercel only /tmp is writable: the demo database lives there and resets with each instance.
    const file = process.env.DB_PATH || (process.env.VERCEL ? "/tmp/albert.sqlite" : path.join(process.cwd(), "data", "albert.sqlite"))
    fs.mkdirSync(path.dirname(file), { recursive: true })
    const db = new DatabaseSync(file)
    db.exec("PRAGMA foreign_keys = ON")
    db.exec(SCHEMA)
    g.__albertDb = db
    seed()
    seedDemoAmbassador()
  }
  return g.__albertDb
}

export const one = <T>(sql: string, ...p: SQLInputValue[]) => conn().prepare(sql).get(...p) as T | undefined
export const all = <T>(sql: string, ...p: SQLInputValue[]) => conn().prepare(sql).all(...p) as T[]
export const run = (sql: string, ...p: SQLInputValue[]) => conn().prepare(sql).run(...p)

export function log(type: string, detail: string) {
  run("INSERT INTO events (type, detail) VALUES (?, ?)", type, detail)
}

// ---------- ambassadors ----------
export const listAmbassadors = () => all<Ambassador>(`
  SELECT a.*,
    (SELECT COUNT(*) FROM matches m WHERE m.ambassador_id = a.id
       AND m.status != 'reassigned' AND m.matched_at >= datetime('now','-7 days')) AS load_week,
    (SELECT COUNT(*) FROM matches m WHERE m.ambassador_id = a.id AND m.status != 'reassigned') AS total
  FROM ambassadors a ORDER BY a.last_name`)

export const getAmbassador = (id: number) => one<Ambassador>("SELECT * FROM ambassadors WHERE id = ?", id)

export type NewAmbassador = Pick<Ambassador,
  "first_name" | "last_name" | "email" | "gender" | "level" | "program" | "domains" | "languages" | "concerns" | "weekly_cap">

export function addAmbassador(a: NewAmbassador) {
  const r = run(`INSERT INTO ambassadors
    (first_name,last_name,email,gender,level,program,domains,languages,concerns,weekly_cap)
    VALUES (?,?,?,?,?,?,?,?,?,?)`,
    a.first_name, a.last_name, a.email, a.gender, a.level, a.program,
    a.domains, a.languages, a.concerns, a.weekly_cap)
  log("ambassador_added", `${a.first_name} ${a.last_name}`)
  return Number(r.lastInsertRowid)
}

export function updateAmbassadorProfile(id: number, a: Pick<Ambassador, "gender" | "domains" | "languages" | "concerns" | "weekly_cap" | "active">) {
  run("UPDATE ambassadors SET gender=?, domains=?, languages=?, concerns=?, weekly_cap=?, active=? WHERE id=?",
    a.gender, a.domains, a.languages, a.concerns, a.weekly_cap, a.active, id)
  log("ambassador_updated", `#${id}`)
}

export const setAmbassadorActive = (id: number, active: number) =>
  run("UPDATE ambassadors SET active=? WHERE id=?", active, id)

// ---------- prospects ----------
export type NewProspect = Pick<Prospect,
  "first_name" | "last_name" | "role" | "program" | "domain" | "language" | "concern" | "gender" | "gender_pref" | "question" | "phone"
  | "hubspot_id" | "hubspot_stage">

export function addProspect(p: NewProspect) {
  const r = run(`INSERT INTO prospects
    (first_name,last_name,role,program,domain,language,concern,gender,gender_pref,question,phone,hubspot_id,hubspot_stage,consent_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,datetime('now'))`,
    p.first_name, p.last_name, p.role, p.program, p.domain, p.language, p.concern,
    p.gender, p.gender_pref, p.question, p.phone, p.hubspot_id, p.hubspot_stage)
  log("prospect_submitted", `#${r.lastInsertRowid}`)
  return Number(r.lastInsertRowid)
}

export const getProspect = (id: number) => one<Prospect>("SELECT * FROM prospects WHERE id = ?", id)
export const pendingProspects = () => all<Prospect>("SELECT * FROM prospects WHERE status='pending' ORDER BY created_at")

export type ProspectRow = Prospect & {
  match_id: number | null
  match_status: string | null
  amb_first: string | null
  amb_last: string | null
  amb_level: string | null
}
export const listProspects = () => all<ProspectRow>(`
  SELECT p.*, m.id AS match_id, m.status AS match_status,
    a.first_name AS amb_first, a.last_name AS amb_last, a.level AS amb_level
  FROM prospects p
  LEFT JOIN matches m ON m.prospect_id = p.id AND m.status != 'reassigned'
  LEFT JOIN ambassadors a ON a.id = m.ambassador_id
  ORDER BY p.created_at DESC`)

export function reviewProspect(id: number, status: "approved" | "rejected") {
  run("UPDATE prospects SET status=?, reviewed_at=datetime('now') WHERE id=?", status, id)
  if (status === "rejected") run("UPDATE prospects SET phone=NULL WHERE id=?", id)
  log(`prospect_${status}`, `#${id}`)
}

export function setOutcome(id: number, outcome: string) {
  run("UPDATE prospects SET outcome=? WHERE id=?", outcome, id)
  log("outcome_set", `#${id} ${outcome}`)
}

export function deleteProspect(id: number) {
  run("DELETE FROM prospects WHERE id=?", id)
  log("prospect_deleted", `#${id}`)
}

// ---------- matches ----------
export function createMatch(prospectId: number, ambassadorId: number, score: number) {
  run("INSERT INTO matches (prospect_id, ambassador_id, score) VALUES (?,?,?)", prospectId, ambassadorId, score)
  log("matched", `prospect #${prospectId} -> ambassador #${ambassadorId} (score ${score})`)
}

export const getMatch = (id: number) => one<Match>("SELECT * FROM matches WHERE id=?", id)

export const activeMatchFor = (prospectId: number) =>
  one<Match>("SELECT * FROM matches WHERE prospect_id=? AND status != 'reassigned'", prospectId)

export const unmatchedApproved = () => all<Prospect>(`
  SELECT p.* FROM prospects p WHERE p.status='approved'
  AND NOT EXISTS (SELECT 1 FROM matches m WHERE m.prospect_id=p.id AND m.status!='reassigned')`)

export type AmbassadorMatch = Match & Pick<Prospect,
  "first_name" | "last_name" | "role" | "program" | "domain" | "language" | "concern" | "question" | "phone">
export const matchesForAmbassador = (ambId: number) => all<AmbassadorMatch>(`
  SELECT m.*, p.first_name, p.last_name, p.role, p.program, p.domain, p.language, p.concern,
    p.question, p.phone
  FROM matches m JOIN prospects p ON p.id = m.prospect_id
  WHERE m.ambassador_id=? AND m.status != 'reassigned'
  ORDER BY CASE m.status WHEN 'assigned' THEN 0 WHEN 'contacted' THEN 1 ELSE 2 END, m.matched_at`, ambId)

export type MatchRow = Match & Pick<Prospect, "first_name" | "last_name" | "role" | "program" | "domain"> & {
  amb_first: string
  amb_last: string
  amb_level: string
  age_hours: number
}
export const listMatches = () => all<MatchRow>(`
  SELECT m.*, p.first_name, p.last_name, p.role, p.program, p.domain,
    a.first_name AS amb_first, a.last_name AS amb_last, a.level AS amb_level,
    (julianday('now') - julianday(m.matched_at)) * 24 AS age_hours
  FROM matches m JOIN prospects p ON p.id=m.prospect_id JOIN ambassadors a ON a.id=m.ambassador_id
  WHERE m.status != 'reassigned'
  ORDER BY m.matched_at DESC`)

// The prospect's phone is only needed until the ambassador has sent the first message.
export function markContacted(matchId: number, ambId: number) {
  const m = one<Match>("SELECT * FROM matches WHERE id=? AND ambassador_id=?", matchId, ambId)
  if (!m || m.status !== "assigned") return
  run("UPDATE matches SET status='contacted', contacted_at=datetime('now') WHERE id=?", matchId)
  run("UPDATE prospects SET phone=NULL WHERE id=?", m.prospect_id)
  log("contacted", `match #${matchId}`)
}

export function markCompleted(matchId: number, ambId: number) {
  const r = run(`UPDATE matches SET status='completed', completed_at=datetime('now')
       WHERE id=? AND ambassador_id=? AND status='contacted'`, matchId, ambId)
  if (r.changes) log("completed", `match #${matchId}`)
}

export function retireMatch(matchId: number) {
  run("UPDATE matches SET status='reassigned' WHERE id=?", matchId)
  log("reassigned", `match #${matchId}`)
}

// ---------- reminders & retention ----------
// Ambassadors get one reminder 24h after assignment if they have not reached out yet.
// In production this would send an email; the demo records it in the events log.
export function runReminderCheck() {
  const due = all<{ id: number; email: string | null }>(`
    SELECT m.id, a.email FROM matches m JOIN ambassadors a ON a.id=m.ambassador_id
    WHERE m.status='assigned' AND m.reminder_sent_at IS NULL
    AND m.matched_at <= datetime('now','-24 hours')`)
  for (const d of due) {
    run("UPDATE matches SET reminder_sent_at=datetime('now') WHERE id=?", d.id)
    log("reminder_sent", `match #${d.id} to ${d.email ?? "ambassador (no email yet)"}`)
  }
  const purged = run(`UPDATE prospects SET phone=NULL WHERE phone IS NOT NULL
    AND created_at <= datetime('now', ?)`, `-${PHONE_RETENTION_DAYS} days`)
  if (purged.changes) log("phones_purged", `${purged.changes} past retention`)
  return due.length
}

export type Event = { id: number; at: string; type: string; detail: string }
export const recentEvents = (n = 50) => all<Event>("SELECT * FROM events ORDER BY id DESC LIMIT ?", n)

// ---------- stats ----------
export type LevelStats = {
  level: string
  matches: number
  contacted: number
  completed: number
  avg_hours: number | null
  applied: number
  enrolled: number
}
export const statsByLevel = () => all<LevelStats>(`
  SELECT a.level,
    COUNT(m.id) AS matches,
    SUM(m.status IN ('contacted','completed')) AS contacted,
    SUM(m.status = 'completed') AS completed,
    AVG(CASE WHEN m.contacted_at IS NOT NULL
      THEN (julianday(m.contacted_at) - julianday(m.matched_at)) * 24 END) AS avg_hours,
    SUM(p.outcome IN ('applied','admitted','enrolled')) AS applied,
    SUM(p.outcome = 'enrolled') AS enrolled
  FROM matches m JOIN ambassadors a ON a.id=m.ambassador_id JOIN prospects p ON p.id=m.prospect_id
  WHERE m.status != 'reassigned'
  GROUP BY a.level ORDER BY a.level`)

export type Totals = { prospects: number; pending: number; matches: number; overdue: number; ambassadors: number }
export const totals = () => one<Totals>(`SELECT
  (SELECT COUNT(*) FROM prospects) AS prospects,
  (SELECT COUNT(*) FROM prospects WHERE status='pending') AS pending,
  (SELECT COUNT(*) FROM matches WHERE status!='reassigned') AS matches,
  (SELECT COUNT(*) FROM matches WHERE status='assigned'
     AND matched_at <= datetime('now','-48 hours')) AS overdue,
  (SELECT COUNT(*) FROM ambassadors WHERE active=1) AS ambassadors`)!

export const exportRows = () => all<Record<string, unknown>>(`
  SELECT p.id, p.first_name, p.last_name, p.role, p.program, p.domain, p.language, p.concern,
    p.status, p.outcome, p.created_at, p.reviewed_at,
    a.first_name || ' ' || a.last_name AS ambassador, a.level AS ambassador_level,
    m.status AS match_status, m.matched_at, m.contacted_at, m.completed_at
  FROM prospects p
  LEFT JOIN matches m ON m.prospect_id=p.id AND m.status!='reassigned'
  LEFT JOIN ambassadors a ON a.id=m.ambassador_id
  ORDER BY p.created_at`)
