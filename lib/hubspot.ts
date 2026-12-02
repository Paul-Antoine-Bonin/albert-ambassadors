// Gate: only applicants known to HubSpot, at a "credible" stage, can request an ambassador.
//
// Production: create a HubSpot private app with the scope `crm.objects.contacts.read` and set
//   HUBSPOT_ACCESS_TOKEN       the private app token
//   HUBSPOT_ELIGIBLE_PROPERTY  contact property to test (default: lifecyclestage)
//   HUBSPOT_ELIGIBLE_VALUES    comma list of accepted values (default: salesqualifiedlead,opportunity,customer)
// Without a token the gate runs in demo mode against DEMO_CONTACTS below.
import "server-only"
import crypto from "node:crypto"

export type Verification =
  | { ok: true; token: string; firstName: string; lastName: string; stage: string; demo: boolean }
  | { ok: false; reason: "invalid" | "not_found" | "not_eligible" | "error"; demo: boolean }

const TOKEN = process.env.HUBSPOT_ACCESS_TOKEN
const PROPERTY = process.env.HUBSPOT_ELIGIBLE_PROPERTY || "lifecyclestage"
const VALUES = (process.env.HUBSPOT_ELIGIBLE_VALUES || "salesqualifiedlead,opportunity,customer")
  .split(",").map((v) => v.trim().toLowerCase()).filter(Boolean)

export const hubspotDemoMode = !TOKEN

// Demo mode only. Fictional applicants.
export const DEMO_CONTACTS: Record<string, { id: string; firstname: string; lastname: string; stage: string }> = {
  "candidat@exemple.fr": { id: "demo-1001", firstname: "Léna", lastname: "Martin", stage: "opportunity" },
  "prospect@exemple.fr": { id: "demo-1002", firstname: "Tom", lastname: "Leroy", stage: "subscriber" },
}

// ---- signed verification ticket, carried by the quiz until submission ----
const g = globalThis as unknown as { __hsSecret?: string }
const secret = () => (g.__hsSecret ??= process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex"))
const TTL_MS = 60 * 60 * 1000

function sign(payload: object) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url")
  return `${body}.${crypto.createHmac("sha256", secret()).update(body).digest("base64url")}`
}

export function readTicket(token: string | undefined): { id: string; stage: string } | null {
  if (!token) return null
  const [body, sig] = token.split(".")
  if (!body || !sig) return null
  const expected = crypto.createHmac("sha256", secret()).update(body).digest("base64url")
  if (expected.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return null
  const p = JSON.parse(Buffer.from(body, "base64url").toString()) as { id: string; stage: string; exp: number }
  return p.exp > Date.now() ? { id: p.id, stage: p.stage } : null
}

async function findContact(email: string) {
  if (!TOKEN) return DEMO_CONTACTS[email] ?? null
  const res = await fetch("https://api.hubapi.com/crm/v3/objects/contacts/search", {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      filterGroups: [{ filters: [{ propertyName: "email", operator: "EQ", value: email }] }],
      properties: ["firstname", "lastname", PROPERTY],
      limit: 1,
    }),
    cache: "no-store",
  })
  if (!res.ok) throw new Error(`HubSpot ${res.status}`)
  const data = (await res.json()) as { results?: { id: string; properties: Record<string, string | null> }[] }
  const c = data.results?.[0]
  if (!c) return null
  return { id: c.id, firstname: c.properties.firstname ?? "", lastname: c.properties.lastname ?? "", stage: c.properties[PROPERTY] ?? "" }
}

export async function verifyApplicant(rawEmail: string): Promise<Verification> {
  const demo = hubspotDemoMode
  const email = rawEmail.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return { ok: false, reason: "invalid", demo }
  try {
    const c = await findContact(email)
    if (!c) return { ok: false, reason: "not_found", demo }
    if (!VALUES.includes(c.stage.toLowerCase())) return { ok: false, reason: "not_eligible", demo }
    return {
      ok: true, demo, firstName: c.firstname, lastName: c.lastname, stage: c.stage,
      token: sign({ id: c.id, stage: c.stage, exp: Date.now() + TTL_MS }),
    }
  } catch {
    return { ok: false, reason: "error", demo }
  }
}
