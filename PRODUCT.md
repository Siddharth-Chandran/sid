# Product

<!-- impeccable:product-schema 1 -->

> **Context provenance (§0.1 / §0.3):** Captured directly from the Master Build Brief (`docs/BRIEF_REFERENCE.md`, 13 December 2026) per brief precedence rules. Every unverified fact is explicitly flagged `[[NEEDS]]` and consolidated in `docs/CONTENT_GAPS.md` for Owner Checkpoint 1; nothing is fabricated.

## Platform

web

## Stack

TypeScript, Next.js (App Router, static export or ISR), React Three Fiber (`@react-three/fiber`) + `three` + `@react-three/drei`, custom GLSL/TSL shaders (`WebGLRenderer` primary with feature-detected WebGPU on a single scene code path), GSAP + ScrollTrigger, Lenis, Zustand, CSS variables, Web Audio API, Vitest + Playwright. Deployment target: Vercel or Cloudflare Pages.

## Users

Ordered strictly by priority (§1):

1. **Studio recruiters and design leads (Primary):** Scanning candidates under severe time pressure; they decide in 20–30 seconds whether to keep reading. They must reach Karthic's résumé, three strongest projects, and direct contact in under 30 seconds *without playing anything* or waiting on WebGL.
2. **Fellow game designers (Secondary):** Inspecting systems depth—core loops, economies, AI behaviours, difficulty curves, progression, and iteration rationale—to judge how Karthic thinks and communicates with engineering and art teams.
3. **Gamers and peers (Tertiary):** Exploring the site as an interactive playtest, poking at toys and Systems Lab instruments, hunting hidden achievements, and sharing their Playtest Report.

## Product Purpose

- **One-line pitch:** A portfolio that behaves like a playtest. The visitor is the player, Karthic is the designer, and every project is a toy you can touch before you read a word about it.
- **Three jobs the site must do:**
  1. **Get him hired:** Résumé, top three projects, and contact reachable in under 30 seconds with zero gameplay gatekeeping.
  2. **Prove systems thinking:** Demonstrate how Karthic designs rules, loops, economies, AI, difficulty, and iteration—not just screenshots of finished levels.
  3. **Show he is a player:** Let taste, play culture, and craft shine through without clichés.
- **Target feeling:** *This person designs experiences with rules, and the site is one of them.*

## Positioning

- **Subject:** Karthic Chandran, Game Designer based in Bangalore.
- **Positioning edge (internal strategy, not marketing copy):** A systems-first designer who ships (`10+ 3D games` across sports, racing, roguelike, casual, and AR genres), who speaks engineering fluently (Unity, Unreal, C#, Shader Graph, custom 3D engine & UGC logic tools), who understands young audiences and learning curves (Playshifu / Terrabyte Technologies), and who pairs formal design training (M.Des Digital Game Design, NID Bengaluru) with engineering rigor (B.Tech Production Engineering, NIT Calicut). Lead with systems and shipped proof—never with generic "passion for games."
- **Lane:** `playful-precise designer-player`.

## Operating Context

- **Dual-mode architecture:**
  - **Experience Mode (default on `/`):** One persistent WebGL canvas layered behind real, semantic HTML routes. Boot calibration -> `PRESS START` title -> playable Overworld with 8 gray-box-to-textured project worlds -> interactive toys -> Design X-ray case studies -> Systems Lab -> Save File -> Continue? contact.
  - **Recruiter Mode (`?mode=fast`):** Identical real content, zero WebGL, zero intro, instant load, honoring `prefers-color-scheme` with a high-contrast light drafting-paper theme. Accessible immediately on first screen and inside the persistent Pause Menu (`Esc` / `Start`).
- **Route map (§5):**
  - `/` — Boot -> Title -> Overworld (with Fast Travel via `/` or `Tab` and mandatory parallel DOM destination list)
  - `/work` — Level Select (recruiter-friendly index of all 8 projects)
  - `/work/[slug]` — 8 linkable, SSR-rendered case study pages (toy shell + 10-module write-up + Design X-ray)
  - `/lab` — Systems Lab (5 interactive design instruments with live charts, JSON export, Karthic caption slot, and local Playtest Report)
  - `/about` — Save File (scannable résumé, experience, education, awards, skills, languages, hosted PDF + HTML résumé)
  - `/art` — 3D Models & Stop Motion (linking out to Behance + local viewer slots)
  - `/playing` — Player Profile (Now Playing, Hall of Fame, genre radar, design lessons—ships clean empty state until Karthic supplies real entries)
  - `/contact` — Continue? (non-blocking countdown, working form, direct links, one-click email copy)
  - `/404` — Level not found (playful dead end with checkpoint return)
- **Telemetry & privacy:** Quiet local-only session telemetry (time, areas explored, interactions) powering the end-of-session Playtest Report and ~20 achievements. Stored strictly in the visitor's browser (`localStorage` for settings and achievements only). Analytics limited to cookie-less Plausible or Umami.

## Capabilities and Constraints

### Hard Constraints (§2)
- **No visual inheritance:** Inherit zero visual design (layout, palette, typography, image composition, or motion) from the old Framer site (`karthicchandrane.framer.website`). Reuse only verified words, metadata (§3), and original project media obtained properly from Karthic. **Never hotlink the Framer CDN.**
- **No cloning:** Study inspiration references (§3.5) for craft and mechanics only; never copy layouts, visuals, or code. Explicitly **never reuse the cartridge or beat-'em-up premise** from playable portfolio references.
- **Content is never gated behind play:** Every case study, résumé fact, and contact method exists as real, indexable HTML at real URLs, readable without WebGL or JavaScript flourishes.
- **GPU-hungry, never reckless:** Scale visual richness across `Off / Low / Medium / High / Ultra` via an Adaptive Quality Manager (60-frame boot benchmark + rolling frame-time monitor with hysteresis). Never freeze a laptop or drain a phone.
- **Client IP protection:** *Thunder Warrior* and *Soccer Super Striker* are client work (Playshifu / Terrabyte Technologies). Use only publicly released material. Recreate mechanics strictly as **Illustrative** toys with invented tuning values—never proprietary data, art, or code—and visibly label them **Illustrative**.
- **Licensing:** Original or properly licensed assets, fonts, and audio only. Track every dependency and media slot in `docs/LICENSES.md`.
- **Internationalization readiness:** Ship in English (`en`) with an i18n-ready content schema prepared for Hindi (`hi`), Malayalam (`ml`), and Tamil (`ta`).

### Explicit Anti-References (§2)
- The old Framer portfolio's visual presentation (`karthicchandrane.framer.website`).
- AI-slop signatures: purple-to-blue gradients, violet/lavender UI washes, glassmorphism card stacks, generic bento grids, Inter / Roboto / Space Grotesk as the hero display face, neon-cyberpunk clichés, emoji used as UI icons, floating decorative 3D blobs, fake testimonials, lorem ipsum, and banned buzzwords.
- Playable portfolios that force users through a mini-game or intro sequence before revealing work or contact links.

### Scope Tiers (§15)
- **P0 (Must ship):** Recruiter mode, content-complete case studies (with honest `[[NEEDS]]` where pending), About & résumé, working contact, Adaptive Quality Manager, accessibility baseline, SEO.
- **P1 (The wow):** Boot & calibration, `PRESS START` title, Overworld with spatial paint-reveal texturing, render-target portal transitions, all 8 toys, Design X-ray, Pause Menu & settings, 3 priority Lab instruments (rubber-band racer, economy faucet/sink, difficulty vs. skill), achievements, Playtest Report.
- **P2 (The delight):** Player Profile, Art viewer, spline track & formation Lab instruments, opt-in Web Audio sound design, gamepad rumble, easter eggs, shareable Playtest Report image.

## Brand Commitments

- **Creative metaphor (§4):** **THE PLAYTEST** — the visitor is a playtester stepping into a gray-box blockout level that earns its texture pass wherever attention and input land. Every interactive moment must pass one test: *What does this reveal about how Karthic designs?* If it reveals nothing, cut it.
- **Voice (§11):** First person, dry, specific, a little mischievous. Short sentences. Grounded in concrete designer verbs: `tune`, `cut`, `rebalance`, `playtest`, `instrument`.
- **Banned words (zero tolerance across UI, copy, metadata, and docs):** `passionate`, `seamless`, `elevate`, `unleash`, `cutting-edge`, `synergy`.
- **Old-site tagline (Karthic's words, verified §3.1):** *"Game Designer specialising in gameplay, systems and level design, with experience shipping 10+ 3D games across multiple genres."*
- **Draft copy status:** Draft UI copy in §11 (`PRESS START`, boot lines, overworld hint, 404, Continue?, footer) is held as draft pending Karthic's approval.

## Evidence on Hand

### Verified Real Facts (§3.1–§3.3)
- **Identity & links:** Karthic Chandran · Game Designer · Bangalore · `karthicchandran33@gmail.com` · `karthicc.itch.io` · `linkedin.com/in/karthic-chandran` · phone `+91 94005 49107` (recommended for résumé PDF only to avoid spam, pending confirmation).
- **Experience:**
  - *Game Designer*, Terrabyte Technologies Pvt Ltd (Playshifu), Bangalore (Dec 2023 – Jul 2025): Mobile 3D games across sports, racing, roguelike, casual, and AR genres for children and teens on the Terra platform; end-to-end mechanics, controls, level progression, AI behaviours, combat, multiplayer, in-game economies; spline-based track systems, roguelike progression, AI rubber-banding; custom 3D engine, instant build system, UGC logic tools; improved retention, completion rate, and session time (exact figures not provided—do not invent).
  - *Game Design Intern*, Playshifu (Jun – Dec 2023): Obby, puzzle, and educational mobile games for ages 6–13; onboarding, difficulty balancing, learning curves, playtesting, GDDs, shaders, VFX, audio integration.
- **Education:**
  - M.Des Digital Game Design, NID Bengaluru (2021–2024) — graduation project: *Designing Multiplayer Games where Fun and Cognitive Growth Unite*.
  - B.Tech Production Engineering, NIT Calicut (2016–2020) — graduation project: *Bio-degradable Implants in Orthopedic Fixation*.
- **Awards:**
  - Xbox Game Studios Game Camp (Asia): recognised for developing and pitching a game.
  - 3rd prize, BYOG 2022 game jam by IGDC, for *Press Start to Play*.
- **Skills & languages:** Level design, narrative design, GDDs, economy design, game design principles; Unity, Unreal; Shader Graph, C#, visual scripting; Adobe CC, Figma, Blender, Notion, Google Docs/Slides, GitHub; English, Hindi, Malayalam, Tamil.
- **8 Real Projects (suggested hub order, strongest & most shipped first):**
  1. *Thunder Warrior* (Client · Android/iOS · Behance `238806049`)
  2. *Soccer Super Striker* (Client · Android/iOS · Behance `238110815`)
  3. *Teli x Pot* (Personal · Behance `211227305`)
  4. *Root In Love* (Jam · YouTube `fnwV7gF-YgM`)
  5. *Bone Voyage* (Jam · Behance `207379233`)
  6. *Press Start to Play* (Jam · BYOG 2022 3rd prize · Behance `158962211`)
  7. *Top of Tetris* (Jam · BYOG 2025 · `sangeeth.itch.io/byog-2025`)
  8. *Moon is Cheese* (Personal · Behance `158070871`)
- **Art links (§3.2):** 3D Models (`behance.net/gallery/157767925`) and Stop Motion (`behance.net/gallery/157743783`).

### Explicit Absences (`[[NEEDS]]` — Must Never Be Fabricated)
All gaps below are tracked in `docs/CONTENT_GAPS.md` and must remain visibly marked or gracefully omitted until supplied by Karthic:
- `[[NEEDS: locally hosted résumé PDF file]]` (replaces Google Drive link).
- `[[NEEDS: original project media assets]]` (screenshots, GIFs, videos, 16 *Root In Love* files, Art GLBs/stop-motion stills—never hotlink Framer CDN).
- `[[NEEDS: case-study depth across all 8 projects]]` (exact role, team size, duration, engine, ship status/dates, approved balancing numbers, iteration logs, outcomes, 1-sentence `Design note` per toy).
- `[[NEEDS: official title confirmation]]` (*Soccer Super Strike* vs *Soccer Super Striker*).
- `[[NEEDS: true mechanic details]]` (*Teli x Pot* exact projectile property mutations; *Bone Voyage* real body parts and abilities; *Press Start to Play* exact comedic twist; *Top of Tetris* teammate credit and Karthic's exact role).
- `[[NEEDS: honest link-type confirmation]]` (`Play` / `Watch` / `Read` for Behance/itch.io links).
- `[[NEEDS: Player Profile real data]]` (`content/en/playing.json` ships empty in production—never invent favorite games).
- `[[NEEDS: Systems Lab captions]]` (2-line caption per instrument tying it back to shipped work).
- `[[NEEDS: owner approval]]` on draft §11 copy, achievement names, and keeping phone number PDF-only.

## Product Principles

1. **Content never hides behind play:** Every recruiter or hiring lead can read Karthic's best work, download his résumé, and reach him in under 30 seconds on pure semantic HTML.
2. **Every mechanic explains the designer:** If an animation, shader, or interactive toy does not clarify how Karthic thinks about rules, loops, or feel, cut it.
3. **Zero fabrication, honest gaps:** Ship real facts only. Missing metrics, media, and mechanics are surfaced cleanly as `[[NEEDS]]` or omitted—never smoothed over with invented numbers or stock fluff.
4. **Ambitious on hardware, gentle by default:** Earn the GPU budget on desktops through measured quality tiers while keeping phones cool, Recruiter mode instant, and Calm/Reduced Motion first-class.
5. **Playful precision over template polish:** Own the game-editor / playtest drafting craft rather than borrowing generic SaaS layouts or cloning other playable portfolios.

## Accessibility & Inclusion

- **Standard:** WCAG 2.2 AA minimum across all routes, toys, and HUD overlays.
- **Navigation & input parity:** Full keyboard navigation, visible focus rings, skip links, semantic HTML landmarks, gamepad parity, and >=44px touch targets with >=8px spacing on mobile.
- **Canvas accessibility:** WebGL canvases are `aria-hidden="true"` and paired with a mandatory parallel semantic DOM destination list in the Overworld plus real HTML controls for every toy and route.
- **Visual & cognitive comfort:**
  - `prefers-color-scheme` honored in Recruiter Mode with a verified high-contrast light theme (>=4.5:1 text/accent contrast).
  - `prefers-reduced-motion` honored automatically (opacity fades replacing movement, halted ambient drift).
  - Explicit **Calm mode** toggle offered on the very first Boot screen and inside the Pause Menu (no flashes, minimal motion, calm audio, no rumble).
  - **Readable mode** toggle switching display/body text to a neutral system font stack with generous line height.
  - Photosensitivity notice + hard cap of `<= 3 flashes/second` with no large high-contrast strobing.
- **Live feedback:** Achievements and telemetry alerts announce via a polite ARIA live region (`aria-live="polite"`) and never steal keyboard focus.
- **Language readiness:** English launch copy with clean string extraction ready for `hi`, `ml`, and `ta`.
