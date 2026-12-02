# Albert Ambassadors (demo)

Matches Albert School prospects (future students and parents) with current students, who reach out on WhatsApp.

Next.js 16, TypeScript, Tailwind v4, shadcn/ui, Motion. Data in a local SQLite file (built-in `node:sqlite`, Node 22.13 or later). Interface in English, French, Spanish (Castilian) and Italian.

## Run

```bash
npm install
cp .env.example .env.local   # optional: HubSpot token, session secret
DEMO_FICTIONAL=1 npm run dev
```

Open http://localhost:3000. With `DEMO_FICTIONAL=1` the database starts with ten fictional students and a demo ambassador (Inès Moreau). Without it, the ambassador list is read from `lib/data/ambassadeurs.csv` if that file exists (it is not in this repository: see Ambassadors). `npm run reset` (server stopped) wipes the database.

## Phone format

The whole app runs inside a virtual iPhone (`components/phone-frame.tsx`), with a side panel linking to the three demo views. Below 640px wide (a real phone) the frame disappears and the app is full screen. Pages scroll inside `#app-scroll`; use `min-h-[100cqh]` for full screen height and avoid `sm:`/`md:`/`lg:` breakpoints inside pages, since they follow the browser window, not the phone.

## Pages

| Path | Who | What |
|---|---|---|
| `/` | Prospects | Gmail simulation: the Round 1 campaign email arrives (push notification), opens in Gmail's message view, and "Parler aux étudiants" opens the platform in an in-app browser |
| `/platform` | Prospects | Short landing page: typewriter hero, three steps, privacy note, floating dock |
| `/quiz` | Prospects | Multi-step quiz in parts (You, Interests, Match, Contact) with a progress bar. Fields and topics: pick up to 3. Number keys pick an option |
| `/login` | Students, staff | Demo sign-in (Google SSO in production) |
| `/ambassador` | Ambassadors | Assigned prospects, WhatsApp button with prefilled message, profile |
| `/admin` | Admissions | Three tabs: À traiter (new requests, follow-ups), Suivi (progress, outcomes, stats by level, CSV), Ambassadeurs (list, add, CSV import) |
| `/privacy` | Everyone | Privacy notice |

## Plugin on albertschool.com

Paste once in the site's custom code (Webflow: Project settings, Custom code, Footer):

```html
<script src="https://AMBASSADORS-HOST/embed.js" defer></script>
```

It adds a "Parler aux étudiants" button that opens the platform in a window. Any element with `data-albert-ambassadors` opens it too, and `data-button="false"` on the script hides the floating button. Test page: `/embed-test.html`.

Inside the iframe the app drops the phone frame (detected with the `Sec-Fetch-Dest: iframe` header). Only the origins in `EMBED_ORIGINS` may embed it; `/admin`, `/ambassador` and `/login` can never be embedded.

## HubSpot gate

The quiz asks for the email used for the application and checks it in HubSpot (`lib/hubspot.ts`). Only contacts whose `HUBSPOT_ELIGIBLE_PROPERTY` is in `HUBSPOT_ELIGIBLE_VALUES` can continue. The email is not stored: the request keeps the HubSpot contact id and stage, which also allows matching outcomes against HubSpot later. Names are pre-filled from HubSpot.

Setup: create a HubSpot private app with the scope `crm.objects.contacts.read`, then fill `.env.local` from `.env.example`. Without a token the gate runs in demo mode (`candidat@exemple.fr` is eligible, `prospect@exemple.fr` is not).

## Languages

All strings are in `lib/i18n.ts` (platform, quiz, dashboards, admin messages) and `lib/email-i18n.ts` (Gmail simulation and campaign email), with one block per language: `en`, `fr`, `es`, `it`. The choice is kept in the `lang` cookie; without it, the browser's language decides. Demo links accept `?lang=`, for example `/demo/prospect?lang=es`.

Stored values (fields, topics, languages) stay in English in the database; `label()` translates them for display. Prospects pick their conversation language among French, English, Spanish and Italian, and are only matched with ambassadors who speak it. The WhatsApp first message is prefilled in that language (`lib/whatsapp.ts`).

## Ambassadors

The real ambassador list is not in this repository. To load it, put a CSV at `lib/data/ambassadeurs.csv` (columns `first_name,last_name,level`, optional `email` and `gender`) before the first start, or import it later from the admin Ambassadors tab. Rows without gender, fields or languages are completed by each student in their profile; until then they are only matched with prospects who have no gender preference.

## Database

Four tables, created at startup from `SCHEMA` in `lib/db.ts`. All reads and writes go through that file, so moving to another database (Supabase, or the ambassador platform's own) means rewriting `lib/db.ts` only.

| Table | Content |
|---|---|
| `ambassadors` | Name, Albert email, gender (`F`, `M`, `X`), level (B1 to M2), program, fields, topics and languages (comma-separated, English values), weekly cap, active |
| `prospects` | Name, role (student or parent), quiz answers, gender and preference, optional question, WhatsApp number (deleted after first contact or after 30 days), HubSpot contact id and stage, consent time, status, outcome |
| `matches` | Prospect, ambassador, score, status (`assigned`, `contacted`, `completed`, `reassigned`) and timestamps |
| `events` | Activity log (approvals, reminders, imports) |

To plug in an existing ambassador base, the `ambassadors` table is the only one to map: campus, level and fields can come from it directly instead of the student filling in their profile.

## Flow

1. The prospect fills in the quiz. Students who say they are a girl can choose the ambassador's gender.
2. Admissions approves; matching is automatic.
3. The ambassador opens WhatsApp, sends the first message, and clicks "I've sent the first message". The prospect's number is deleted then.
4. Reminder at 24h if nothing was sent, overdue flag at 48h, manual reassign.
5. Admissions sets outcomes by hand; Stats and the CSV export break them down by ambassador level.

## Code map

- `lib/db.ts`: all storage. Only file to rewrite for Supabase.
- `lib/matching.ts`: filters (active, weekly cap, language, gender) then score (program +3, first shared field +3 and +1 per extra one, +1 per shared topic, minus 0.5 per match this week).
- `app/actions.ts`: Server Actions, each one checks the session.
- `components/quiz.tsx`: the quiz.
- `components/gmail-simulation.tsx`, `components/campaign-email.tsx`: the inbox and the campaign email, rebuilt from `campagne-round1-mobile.html` (other inbox senders are fictional).
- `components/ui/typewriter.tsx`, `components/ui/animated-dock.tsx`: provided components (dock gained an optional `label` for accessibility and a tooltip).
- `components/brand.tsx`: wordmark, floating orbs, curved section edges.

## Brand

Colors from albertschool.com: navy `#202448`, sky `#2EAEE0`, mist `#EAEFF6`. Body font Work Sans (same as the site). Headings use IBM Plex Sans as a free stand-in for At Textual, the school's paid font. Fonts are self-hosted through `@fontsource`.

## Before going live

| Demo | Production |
|---|---|
| Visual Google sign-in (account picker) | Google SSO limited to Albert accounts |
| SQLite in `data/` | Supabase Postgres |
| Reminders written to the activity log | Email to the ambassador |
| localhost | Vercel |
| Privacy notice placeholder | Text validated by the school's DPO |
| Photos supplied for the demo | Check usage rights with the communications team |
