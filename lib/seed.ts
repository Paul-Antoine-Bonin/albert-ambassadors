// First start: the real ambassador list (lib/data/ambassadeurs.csv, cleaned from the
// admissions spreadsheet) plus a few fictional pending requests so the admin queue is not empty.
// No conversations are invented for real students.
import fs from "node:fs"
import path from "node:path"
import { addAmbassador, addProspect, createMatch, log, one, run } from "./db"
import { importAmbassadorsCsv } from "./ambassador-import"
import { DEMO_AMBASSADORS_CSV } from "./data/ambassadeurs-demo"

type SeedProspect = [
  first: string, last: string, role: "student" | "parent", program: string, domain: string, language: string,
  concern: string, gender: "F" | "M" | "X", pref: "F" | "M" | "any", question: string, ageHours: number,
]

export function seed() {
  if ((one<{ n: number }>("SELECT COUNT(*) AS n FROM ambassadors")?.n ?? 0) > 0) return false

  // The public demo (Vercel) uses fictional students: the real list stays off the internet.
  const csv = path.join(process.cwd(), "lib", "data", "ambassadeurs.csv")
  if (process.env.VERCEL || process.env.DEMO_FICTIONAL) importAmbassadorsCsv(DEMO_AMBASSADORS_CSV)
  else if (fs.existsSync(csv)) importAmbassadorsCsv(fs.readFileSync(csv, "utf8"))

  const prospects: SeedProspect[] = [
    ["Sarah", "Bonnet", "student", "Bachelor", "Marketing,Entrepreneurship", "French", "Admissions process,Courses & workload", "F", "any",
      "À quoi ressemble l'entretien oral ?", 3],
    ["Omar", "Haddad", "student", "Master", "Finance", "English", "Internships & careers", "X", "any",
      "Which banks recruit Albert students?", 1],
    ["Clara", "Mercier", "student", "Bachelor", "Maths,Data & AI", "French", "Maths level", "X", "any", "", 0.5],
    ["Marc", "Fournier", "parent", "Bachelor", "Business & Strategy", "French", "Tuition & funding", "X", "any",
      "Quelles aides financières existent ?", 5],
  ]
  for (const [first_name, last_name, role, program, domain, language, concern, gender, gender_pref, question, ageHours] of prospects) {
    const id = addProspect({
      first_name, last_name, role, program, domain, language, concern, gender, gender_pref, question,
      phone: "+33600000000", hubspot_id: `demo-${first_name.toLowerCase()}`, hubspot_stage: "opportunity",
    })
    const ago = `-${ageHours} hours`
    run("UPDATE prospects SET created_at=datetime('now',?), consent_at=datetime('now',?) WHERE id=?", ago, ago, id)
  }
  log("seed", "ambassadors imported, demo requests added")
  return true
}

// Fictional ambassador used by the shareable demo link (/demo/student): a full profile and
// two fictional prospects, so the student view is never empty. Added once, also on older databases.
export const DEMO_AMBASSADOR = { first_name: "Inès", last_name: "Moreau" }

export function demoAmbassadorId() {
  return one<{ id: number }>("SELECT id FROM ambassadors WHERE first_name=? AND last_name=?",
    DEMO_AMBASSADOR.first_name, DEMO_AMBASSADOR.last_name)?.id
}

export function seedDemoAmbassador() {
  if (demoAmbassadorId()) return
  const ambId = addAmbassador({
    ...DEMO_AMBASSADOR, email: null, gender: "F", level: "B2", program: "Bachelor",
    domains: "Maths,Data & AI,Finance", concerns: "Courses & workload,Maths level,Campus life,Housing",
    // Speaks all four demo languages, so a prospect can be matched whatever language they pick.
    languages: "French,English,Spanish,Italian", weekly_cap: 5,
  })
  const demo: [first: string, last: string, role: "student" | "parent", domain: string, concern: string, language: string, question: string, status: "assigned" | "contacted", hours: number][] = [
    ["Lucas", "Petit", "student", "Maths,Data & AI", "Maths level,Courses & workload", "French",
      "Est-ce que le niveau en maths est très élevé en première année ?", "assigned", 6],
    ["Anna", "Schmidt", "student", "Finance", "Campus life,Housing", "English",
      "Is it easy to find a flat near the campus?", "contacted", 30],
  ]
  for (const [first_name, last_name, role, domain, concern, language, question, status, hours] of demo) {
    const id = addProspect({
      first_name, last_name, role, program: "Bachelor", domain, language, concern, gender: "X", gender_pref: "any", question,
      phone: status === "assigned" ? "+33600000000" : null, hubspot_id: `demo-${first_name.toLowerCase()}`, hubspot_stage: "opportunity",
    })
    run("UPDATE prospects SET status='approved', created_at=datetime('now',?), reviewed_at=datetime('now',?) WHERE id=?",
      `-${hours + 2} hours`, `-${hours} hours`, id)
    createMatch(id, ambId, 7)
    run("UPDATE matches SET matched_at=datetime('now',?), status=?, contacted_at=CASE WHEN ?='contacted' THEN datetime('now','-2 hours') END WHERE prospect_id=?",
      `-${hours} hours`, status, status, id)
  }
}
