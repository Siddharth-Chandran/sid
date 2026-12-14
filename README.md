# THE PLAYTEST — Karthic Chandran's Game Design Portfolio

A portfolio built as a playable gray-box level that earns its texture pass wherever attention and input land. Visitors can explore the 3D Overworld, interact with 8 project toys, inspect systems in Design X-ray mode, and test 5 interactive Systems Lab instruments—or switch immediately into **Recruiter Mode (`?mode=fast`)** for zero-WebGL, high-contrast semantic HTML with instant access to Karthic's résumé, top three projects, and contact details.

---

## Architecture Overview

- **Dual-Mode Delivery:**
  - **Experience Mode (`/`)**: One persistent React Three Fiber / Three.js WebGL canvas layered behind semantic Next.js App Router routes. Features Boot calibration (with an Adaptive Quality Manager), `PRESS START` title, spatial paint-reveal Overworld, render-target portal transitions, opt-in Web Audio synthesis, local achievements, and a session Playtest Report.
  - **Recruiter Mode (`?mode=fast`)**: Identical real content, zero WebGL, zero intro, instant load, honoring `prefers-color-scheme` with a high-contrast light drafting-paper theme. Accessible from the Boot screen, Title screen, persistent HUD, and Pause Menu (`Esc`).
- **Routes:**
  - `/` — Boot, Title, and playable Overworld (with `Tab` / `/` Fast Travel + parallel semantic DOM list)
  - `/work` — Level Select index of all 8 projects
  - `/work/[slug]` — 8 SSR case study pages (interactive toy shell + 10-module write-up + `1`–`4` Design X-ray modes)
  - `/lab` — Systems Lab (5 interactive design instruments + JSON export + local Playtest Report)
  - `/about` — Save File (résumé, experience, education, awards, skills, printable & downloadable PDF slot)
  - `/art` — 3D Models & Stop Motion gallery (Behance links + local viewer slots)
  - `/playing` — Player Profile (ships with an honest empty state until populated)
  - `/contact` — Continue? contact screen (validated form, direct email copy, and links)

---

## Local Development & Verification

### Prerequisites

- **Node.js** `>= 20` (LTS recommended) and **npm**
- Chromium browser binaries for Playwright E2E tests (`npx playwright install chromium`)

### Setup & Commands

```bash
# Install dependencies
npm install

# Start local development server (http://localhost:3000)
npm run dev

# Typecheck & lint
npm run typecheck
npm run lint

# Run Vitest unit tests (content schema, quality manager, contact validation, store)
npm test
npm run test:watch

# Run Playwright E2E tests (Desktop 1440×900 & Mobile 390×844)
npm run test:e2e

# Production build & local preview
npm run build
npm start
```

---

## Deployment (Vercel & Cloudflare Pages)

The app runs on standard Next.js App Router (`next build`) with zero external database dependencies and self-hosted WOFF2 fonts via `@fontsource`.

### Vercel

1. Connect the repository in Vercel (`Framework Preset: Next.js`).
2. Keep the default build command (`npm run build`) and output directory.
3. Configure optional environment variables (see below) and deploy.

### Cloudflare Pages

1. Connect the repository in Cloudflare Pages using `@cloudflare/next-on-pages` (or Cloudflare's Next.js adapter) with Node.js compatibility enabled.
2. Set the build command to `npx @cloudflare/next-on-pages` (or `npm run build` for Node-compatible Pages/Workers deployments) and set the same optional environment variables below.

### Environment Variables

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Optional | Canonical base URL for metadata, `sitemap.xml`, and OpenGraph tags (defaults to `https://karthicchandran.com` in [src/app/layout.tsx](file:///Users/sidchan/Projects/kichu-portfio/src/app/layout.tsx)). |
| `CONTACT_SMTP_URL` | Optional | Outbound SMTP relay URL for `POST /api/contact`. |
| `CONTACT_WEBHOOK_URL` | Optional | Alternative webhook relay URL for `POST /api/contact`. |
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` | Optional | Domain key if enabling cookie-less **Plausible** analytics. |
| `NEXT_PUBLIC_UMAMI_WEBSITE_ID` | Optional | Website ID if enabling cookie-less **Umami** analytics. |

> **Contact Form Behaviour (`/api/contact`):** [src/app/api/contact/route.ts](file:///Users/sidchan/Projects/kichu-portfio/src/app/api/contact/route.ts) validates submissions with Zod, enforces a 5-request / 10-minute per-IP rate limit, and checks a hidden honeypot field. If neither `CONTACT_SMTP_URL` nor `CONTACT_WEBHOOK_URL` is set, the endpoint honestly returns `deliveryStatus: "validated_not_sent_no_smtp"` and prompts the visitor to use the direct email button (`karthicchandran33@gmail.com`).
>
> **Privacy & Analytics:** Analytics must remain cookie-less (Plausible or Umami only, zero cookies, zero cross-site tracking). Session telemetry, achievements, and the Playtest Report stay 100% local in the visitor's browser.

---

## Add a Project in 10 Minutes

You can add a 9th project (for example, `09-sky-forge`) without editing the 3D overworld engine:

1. **Create the case study JSON:**
   Copy `content/en/projects/08-moon-is-cheese.json` to `content/en/projects/09-sky-forge.json` and fill in the fields matching `ProjectCaseStudy` in [content/schema.ts](file:///Users/sidchan/Projects/kichu-portfio/content/schema.ts) (`slug`, `order: 9`, `title`, `track`, `shortSummary`, `disciplines`, `toy`, `mediaSlots`, and `modules`). Keep unknown metrics or pending assets marked as `[[NEEDS: ...]]`.

2. **Add the project to the index:**
   Add a matching summary entry to [content/en/projects/index.json](file:///Users/sidchan/Projects/kichu-portfio/content/en/projects/index.json) under `"projects"`.

3. **Register the JSON & 4-color world palette:**
   - In [src/lib/content.ts](file:///Users/sidchan/Projects/kichu-portfio/src/lib/content.ts): import `p09` from `@content/en/projects/09-sky-forge.json`, append `p09 as ProjectCaseStudy` to `PROJECTS_LIST`, and add `'sky-forge': { surface, primary, secondary, ink }` to `WORLD_PALETTES` (ensure `primary`, `secondary`, and `ink` maintain `>= 5.0:1` contrast against `surface`).
   - In [src/styles/tokens.css](file:///Users/sidchan/Projects/kichu-portfio/src/styles/tokens.css): add the matching `--world-sky-forge-surface`, `--world-sky-forge-primary`, `--world-sky-forge-secondary`, and `--world-sky-forge-ink` custom properties.

4. **(Optional) Register an interactive toy:**
   Create a React component accepting `InteractiveToyProps` (`project`, `xrayMode`, `qualityTier`, `calmMode`, `onInteract`) and register it via `registerProjectToy('sky-forge', SkyForgeToy)` from [src/components/toys/registry.tsx](file:///Users/sidchan/Projects/kichu-portfio/src/components/toys/registry.tsx) (see [registerBatchA.ts](file:///Users/sidchan/Projects/kichu-portfio/src/components/toys/batchA/registerBatchA.ts) or [registerBatchB.ts](file:///Users/sidchan/Projects/kichu-portfio/src/components/toys/batchB/registerBatchB.ts) for examples). `ToySlot` automatically mounts any registered toy on `/work/sky-forge`.

5. **Replace `[[NEEDS]]` media & PDF assets:**
   Place locally hosted screenshots, GIFs, or MP4 clips under `public/media/<slug>/` and Karthic's résumé PDF at `public/resume/Karthic-Chandran-Game-Designer-Resume.pdf`, then update the corresponding `src` paths in `content/en/**`. **Never hotlink the old Framer CDN.**

---

## Populating Player Profile (`/playing`) & Art (`/art`)

- **Player Profile (`content/en/playing.json`):**
  Currently ships with `"isEmptyProductionState": true` and empty arrays so no fake favorite games appear in production. To populate `/playing`, update [content/en/playing.json](file:///Users/sidchan/Projects/kichu-portfio/content/en/playing.json) with `isEmptyProductionState: false`, up to 3 `nowPlaying` entries, up to 10 `hallOfFame` entries, `genreRadar`, `designLessonsIStole`, `controllerPreference`, and `gamingTimeline`. (`content/en/playing.dev.json` is strictly a dev fixture and is blocked from production by [src/lib/content.ts](file:///Users/sidchan/Projects/kichu-portfio/src/lib/content.ts).)
- **Art & Craft (`content/en/art.json`):**
  Place exported `.glb` models, poster images, or stop-motion video/frame sequences in `public/media/art/` and replace the `[[NEEDS: ...]]` markers in [content/en/art.json](file:///Users/sidchan/Projects/kichu-portfio/content/en/art.json).

---

## Documentation Index

| Document | Purpose |
|---|---|
| [PRODUCT.md](file:///Users/sidchan/Projects/kichu-portfio/PRODUCT.md) | Product spec, user priorities, voice rules, verified facts, and scope tiers (`P0`–`P2`) |
| [DESIGN.md](file:///Users/sidchan/Projects/kichu-portfio/DESIGN.md) | Authoritative color tokens, 8 world palettes, typography, 8-pt grid, motion tokens, and Adaptive Quality Tiers |
| [docs/BRIEF_REFERENCE.md](file:///Users/sidchan/Projects/kichu-portfio/docs/BRIEF_REFERENCE.md) | Distilled Master Build Brief (§0–§15) |
| [docs/DECISIONS.md](file:///Users/sidchan/Projects/kichu-portfio/docs/DECISIONS.md) | Architecture decisions, skill overrides, and Blockout-to-Texture interpretation choice |
| [docs/CONTENT_GAPS.md](file:///Users/sidchan/Projects/kichu-portfio/docs/CONTENT_GAPS.md) | Complete register of `[[NEEDS]]` slots mapped to owner questions (#1–#16) |
| [docs/FIGMA_HANDOFF.md](file:///Users/sidchan/Projects/kichu-portfio/docs/FIGMA_HANDOFF.md) | Figma design system variables, components, and screen inventory |
| [docs/LICENSES.md](file:///Users/sidchan/Projects/kichu-portfio/docs/LICENSES.md) | Audited package licenses, self-hosted fonts, original code/audio, and media clearance table |
| [docs/PERF.md](file:///Users/sidchan/Projects/kichu-portfio/docs/PERF.md) | Performance budgets, measurement protocol, and Adaptive Quality Manager targets |
| [docs/REFERENCES.md](file:///Users/sidchan/Projects/kichu-portfio/docs/REFERENCES.md) | Inspiration reference analysis and No-Cloning guardrails |
