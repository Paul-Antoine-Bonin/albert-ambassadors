// Demo sign-in. In production this is replaced by Google SSO restricted to Albert accounts.
import "server-only"
import crypto from "node:crypto"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { getAmbassador } from "./db"

const g = globalThis as unknown as { __albertSecret?: string }
const secret = () => (g.__albertSecret ??= process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex"))

const sign = (v: string) => `${v}.${crypto.createHmac("sha256", secret()).update(v).digest("base64url")}`

function unsign(s: string | undefined) {
  if (!s) return null
  const i = s.lastIndexOf(".")
  if (i < 0) return null
  const v = s.slice(0, i)
  const expected = Buffer.from(sign(v))
  const given = Buffer.from(s)
  return expected.length === given.length && crypto.timingSafeEqual(expected, given) ? v : null
}

export async function getSession(): Promise<{ admin?: true; ambassadorId?: number }> {
  const v = unsign((await cookies()).get("sid")?.value)
  if (v === "admin") return { admin: true }
  if (v?.startsWith("amb:")) return { ambassadorId: Number(v.slice(4)) }
  return {}
}

export async function setSession(v: string) {
  ;(await cookies()).set("sid", sign(v), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 86400 })
}

export async function clearSession() {
  ;(await cookies()).delete("sid")
}

export async function requireAdmin() {
  if (!(await getSession()).admin) redirect("/login")
}

export async function requireAmbassador() {
  const { ambassadorId } = await getSession()
  const amb = ambassadorId ? getAmbassador(ambassadorId) : undefined
  if (!amb) redirect("/login")
  return amb
}
