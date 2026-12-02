import type { Metadata } from "next"
import { connection } from "next/server"
import { Logo } from "@/components/brand"
import { LangToggle } from "@/components/lang"
import { SignIn } from "@/components/sign-in"
import { listAmbassadors } from "@/lib/db"
import { getDict } from "@/lib/lang"
import { demoAmbassadorId } from "@/lib/seed"

export const metadata: Metadata = { title: "Sign in" }

export default async function LoginPage() {
  await connection()
  const { t } = await getDict()
  const demoId = demoAmbassadorId()
  const ambassadors = listAmbassadors()
    .filter((a) => a.active)
    .map((a) => ({ id: a.id, name: `${a.first_name} ${a.last_name}`, level: a.level, demo: a.id === demoId }))
    .sort((x, y) => Number(y.demo) - Number(x.demo))
  return (
    <div className="flex min-h-[100cqh] flex-col bg-[#f5f7fb]">
      <header className="flex h-14 items-center justify-between px-4">
        <Logo tone="dark" suffix="Ambassadors" className="[&_svg]:h-5" />
        <LangToggle tone="dark" />
      </header>
      <div className="flex flex-1 flex-col justify-center px-5 pb-16">
        <h1 className="display text-[2.4rem]">{t.login.title[0]} <em>{t.login.title[1]}</em></h1>
        <SignIn ambassadors={ambassadors} />
      </div>
    </div>
  )
}
