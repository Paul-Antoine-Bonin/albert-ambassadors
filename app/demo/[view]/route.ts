// Shareable demo links, one per view: /demo/prospect, /demo/admin, /demo/student (or /demo/etudiant).
// Optional ?lang=fr|en. Admin signs in directly; student opens the (demo) Google sign-in.
import { cookies } from "next/headers"
import { NextResponse, type NextRequest } from "next/server"
import { isLang, LANG_COOKIE } from "@/lib/i18n"
import { clearSession, setSession } from "@/lib/session"

export async function GET(req: NextRequest, ctx: RouteContext<"/demo/[view]">) {
  const { view } = await ctx.params
  const lang = req.nextUrl.searchParams.get("lang")
  if (isLang(lang)) (await cookies()).set(LANG_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" })

  let to = "/"
  if (view === "admin" || view === "admissions") {
    await setSession("admin")
    to = "/admin"
  } else if (view === "student" || view === "etudiant" || view === "ambassador") {
    // Students start on the Google sign-in screen, like the real thing.
    await clearSession()
    to = "/login"
  } else {
    await clearSession()
  }
  return NextResponse.redirect(new URL(to, req.url))
}
