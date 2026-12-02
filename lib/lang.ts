import "server-only"
import { cookies, headers } from "next/headers"
import { dict, isLang, LANG_COOKIE, type Lang } from "./i18n"

// Cookie first, then the browser's preferred language.
export async function getLang(): Promise<Lang> {
  const saved = (await cookies()).get(LANG_COOKIE)?.value
  if (isLang(saved)) return saved
  const first = (await headers()).get("accept-language")?.slice(0, 2).toLowerCase()
  return isLang(first) ? first : "en"
}

export async function getDict() {
  const lang = await getLang()
  return { lang, t: dict[lang] }
}
