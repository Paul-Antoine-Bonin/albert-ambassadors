import type { Metadata } from "next"
import { headers } from "next/headers"
// Self-hosted fonts (no request to Google at runtime).
// IBM Plex Sans is a free stand-in for At Textual, the school's paid heading font:
// thin weights with a bold italic accent, like albertschool.com.
import "@fontsource-variable/work-sans"
import "@fontsource/ibm-plex-sans/200.css"
import "@fontsource/ibm-plex-sans/300.css"
import "@fontsource/ibm-plex-sans/500.css"
import "@fontsource/ibm-plex-sans/700.css"
import "@fontsource/ibm-plex-sans/700-italic.css"
// Gmail simulation (Roboto) and the campaign email (Inter, as in the original newsletter).
import "@fontsource/roboto/400.css"
import "@fontsource/roboto/500.css"
import "@fontsource/roboto/700.css"
import "@fontsource-variable/inter"
import "./globals.css"
import { LangProvider } from "@/components/lang"
import { PhoneFrame } from "@/components/phone-frame"
import { getLang } from "@/lib/lang"

export const metadata: Metadata = {
  title: { default: "Albert Ambassadors", template: "%s | Albert Ambassadors" },
  description: "Talk to a current Albert School student before you apply.",
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Loaded inside an iframe (the albertschool.com plugin): browsers send Sec-Fetch-Dest: iframe.
  const embedded = (await headers()).get("sec-fetch-dest") === "iframe"
  const lang = await getLang()
  return (
    <html lang={lang} className="h-full antialiased">
      <body className="min-h-full bg-navy-deep text-navy">
        <LangProvider lang={lang}>
          <PhoneFrame bare={embedded}>{children}</PhoneFrame>
        </LangProvider>
      </body>
    </html>
  )
}
