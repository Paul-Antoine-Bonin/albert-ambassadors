// Automatic matching: hard filters first, then a score, then the least loaded ambassador.
import "server-only"
import * as store from "./db"
import type { Ambassador, Prospect } from "./db"
import { split } from "./options"

export function genderAllowed(p: Prospect, a: Ambassador) {
  if (p.role === "parent") return true
  if (p.gender === "M") return a.gender === "M"
  if (p.gender === "F" && p.gender_pref !== "any") return a.gender === p.gender_pref
  return true
}

function score(p: Prospect, a: Ambassador) {
  let s = 0
  if (a.program === p.program) s += 3
  // Prospects can pick several fields and topics: first shared field +3, each extra +1; each shared topic +1.
  const fields = split(p.domain).filter((d) => split(a.domains).includes(d)).length
  if (fields) s += 3 + (fields - 1)
  s += split(p.concern).filter((c) => split(a.concerns).includes(c)).length
  return s - 0.5 * a.load_week
}

export function rank(p: Prospect, excludeIds: number[] = []) {
  return store.listAmbassadors()
    .filter((a) => a.active && a.load_week < a.weekly_cap)
    .filter((a) => !excludeIds.includes(a.id))
    .filter((a) => genderAllowed(p, a))
    .filter((a) => split(a.languages).includes(p.language))
    .map((a) => ({ amb: a, score: score(p, a) }))
    .sort((x, y) => y.score - x.score || x.amb.load_week - y.amb.load_week || Math.random() - 0.5)
}

// Returns the chosen ambassador, or null if nobody fits (the prospect then waits in the admin queue).
export function matchProspect(prospectId: number, excludeIds: number[] = []) {
  const p = store.getProspect(prospectId)
  if (!p || p.status !== "approved" || store.activeMatchFor(prospectId)) return null
  const best = rank(p, excludeIds)[0]
  if (!best) {
    store.log("no_match", `prospect #${prospectId}`)
    return null
  }
  store.createMatch(prospectId, best.amb.id, best.score)
  return best.amb
}

export function reassign(matchId: number) {
  const m = store.getMatch(matchId)
  if (!m || m.status !== "assigned") return null
  store.retireMatch(matchId)
  return matchProspect(m.prospect_id, [m.ambassador_id])
}

export function matchWaiting() {
  let n = 0
  for (const p of store.unmatchedApproved()) if (matchProspect(p.id)) n++
  return n
}
