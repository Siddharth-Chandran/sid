# Inspiration References & Competitive Teardown — THE PLAYTEST

> **Scope:** Task §16.3 — Primary deep-dives (5) and secondary scan (16) from `docs/BRIEF_REFERENCE.md` §3.5.
> **Inspection date:** 2026-12-13.
> **Verification standard:** Every URL below was probed via HTTP (`curl` / Python `urllib`) and cross-referenced against live HTML, script transfer sizes (gzipped where served), ARIA/reduced-motion/`<noscript>` markers, and official Awwwards / One Page Love listings. Unreachable or ambiguous URLs are reported honestly without workarounds.
> **Hard guardrail (§2 No Cloning):** Study mechanics, onboarding, and engineering trade-offs — **never** clone layouts, visual aesthetics, or premises. Specifically, **never** reuse the retro cartridge insert/eject or beat-'em-up premise, and **never** gate portfolio content behind gameplay.

---

## Part 1: Primary Deep-Dives

### 1. One Shot: A Playable Portfolio — Sujan Khadgi

- **Creator & Recognition:** Sujan Khadgi (Senior Product Designer) · Awwwards Nominee (submitted 6 Dec 2026).
- **URLs & Status:**
  - Live site: `https://www.sujankhadgi.com` — **Verified Live (`HTTP/2 200`, Vercel)**
  - Listing: `https://www.awwwards.com/sites/one-shot-a-playable-portfolio` — **Verified Live (`HTTP/2 200`)**
- **Observed Technical Telemetry:**
  - Stack: Next.js App Router, Three.js, Canvas API, custom CSS 3D cartridge (`tl-cart-tilt`, `tl-cart-box`, `<canvas class="tl-cart-label">`), sound synthesis/audio (`M` to mute), lazy booklet assets (`/booklet/sm/*.webp`).
  - Initial HTML: `50,153 B` (`542` chars of visible intro/control text).
  - Initial JS transfer sampled: `~214.8 KB` gzipped across 14 Next.js chunks (plus dynamically loaded game/3D chunks).
  - Accessibility/fallback markers in SSR HTML: `47` `aria-*` attributes (good screen-reader hygiene on intro controls/links), `0` `<noscript>` blocks, `prefers-reduced-motion` absent from initial SSR HTML.
- **What Mechanic Delights:**
  - Tactile **cartridge insert-and-eject** CSS/canvas interaction paired with a **curved work ring** and retro **beat-'em-up** boss loop ("rescue Sujan so he can finally finish his portfolio").
  - Explicit keyboard controls surfaced right away (`WASD`/Arrows, `O` hit, `P` jump, `O+P` special, `Enter` start/pause, `Esc` pause, `M` sound toggle) with an animated SVG speaker icon and crisp `<kbd>` chips.
- **What It Costs:**
  - **Content gating:** Initial SSR HTML exposes only the short bio, social links, copy-email button, and control legend; actual case studies/booklet work live behind the playable beat-'em-up/cartridge loop rather than immediately scannable HTML routes.
  - **Input & mobile friction:** Dual-button fighting controls (`O`/`P` + directional movement) require learning arcade inputs and impose high friction on recruiters on a 20-second scan or on small touchscreens.
  - **Fallback gap:** No `<noscript>` fallback and no prominent above-the-fold "Skip game / Recruiter view" escape hatch in the initial SSR DOM.
- **What We Will Do Differently in Karthic's Playtest Portfolio:**
  - **Strict No-Cloning:** Zero cartridge hardware metaphor, zero beat-'em-up combat premise, zero curved ring gimmick. Our metaphor is **Editor Viewport — Blockout -> Texture Pass**, where Karthic is the systems designer and the visitor is playtesting his workspace.
  - **Zero content gating:** Every one of Karthic's 8 projects lives at a real SSR URL (`/work/[slug]`, `/work`, `?mode=fast`) with complete HTML text readable even with JS disabled or WebGL off.
  - **3-second toy rule:** Each project toy teaches itself in <5 seconds with one obvious gesture (pointer/touch/keyboard/gamepad) instead of multi-button arcade combos.

---

### 2. Andy Reff: A Portfolio You Can Play

- **Creator & Recognition:** Andy Reff (Lead Product Designer) · Awwwards Nominee & Special Kudos / UI / UX / Innovation honors.
- **URLs & Status:**
  - Live site: `https://andrewreff.com` — **Verified Live (`HTTP/2 200`, Cloudflare)**
  - Listing: `https://www.awwwards.com/sites/andy-reff-a-portfolio-you-can-play` — **Verified Live (`HTTP/2 200`)**
- **Observed Technical Telemetry:**
  - Stack: Canvas + WebGL + Blender assets delivered via a single compact Vite bundle.
  - Initial HTML: `77,626 B` (**7,636 chars** of rich, real HTML case-study summaries and navigation directly in SSR/initial DOM).
  - JS & CSS transfer: **`47.8 KB` gzipped** (`/assets/oneball-B3hA0n9D.js`) + `21.0 KB` gzipped CSS (`/assets/oneball-Basfl1hq.css`). Exceptionally fast first-load footprint.
  - Accessibility/fallback markers: **`121` `aria-*` attributes**, explicit `<noscript>` notice explaining the first hole is JS-drawn while the rest of the page works, `prefers-reduced-motion` detection, plus `?skip` and `?calm` URL query parameters right in the initial script.
- **What Mechanic Delights:**
  - **Best-in-class first-time guidance:** Opens on Hole 1 (*"It's your shot. Par 4. Stroke 1. Wind 9 SW"*) with a zero-ambiguity two-line prompt (*"Pull back. Let go."*) and two labelled tactical choices (*"The clever idea — 163 yds carry"* vs *"The right shot — 148 yds, dry"*), immediately teaching risk-reward design.
  - **Social ghosts & diegetic helper:** *"Played before you"* markers (Captain Divot, Lady Backspin, Dr. Dogleg) show where others landed, and *"Your caddie — Ask me anything"* offers tactical hints (*"The island is the clever shot. The left edge of the fairway is the right one."*).
  - **Immediate escape hatch:** Primary CTA at the very top of the DOM: `"Skip the hole. Go to the work. Open the menu."` (`href="#front-nine"`), followed by all 8+ case studies (*Mylow*, *HomeCare+*, *Phoenix*, *Access Management*, *DriveCentric*, *Overtur*, *Loyalty*, *Badges*) in clean HTML.
- **What It Costs:**
  - **Single-page anchor model:** All holes feed into one long page (`#front-nine`) rather than deep-linkable individual case-study pages with interactive systems per project.
  - **Single toy mechanic:** Golf swing physics serves as a clever navigation wrapper, whereas a game designer's portfolio needs each project to demonstrate its *own* distinct core mechanic (roguelike ricochet, football formations, root water economy, etc.).
- **What We Will Do Differently in Karthic's Playtest Portfolio:**
  - **Adopt & sharpen its onboarding discipline:** Mirror Andy Reff's `?skip` / `?calm` URL support (`?mode=fast` + Calm Mode), immediate top-of-DOM skip link, and ultra-lean critical path (`< 200 kB` gzipped before canvas).
  - **Upgrade from wrapper to per-project systems:** Instead of one repeated mini-game across 8 projects, Karthic's Overworld uses a neutral blockout-to-texture exploration walk while each `/work/[slug]` hosts a unique 30-second playable toy + Design X-ray (`Final` / `Blockout` / `Systems` / `Numbers`) directly tied to that game's mechanics.

---

### 3. Night Drive Racing Game (`threejspunk.com` / Threejs-Punk Drive)

- **Creators & Recognition:** Anderson Mancini & Sunag · Awwwards SOTD + Developer Award (21 Nov 2026).
- **URLs & Status:**
  - Live site: `https://threejspunk.com` (`308` -> `https://www.threejspunk.com/`) — **Verified Live (`HTTP/2 200`, Vercel)**
  - Listing: `https://www.awwwards.com/sites/night-drive-racing-game` — **Verified Live (`HTTP/2 200`)**
- **Observed Technical Telemetry:**
  - Stack: Three.js `WebGPURenderer`, **TSL (Three Shading Language)**, GPU compute particles, Rapier physics, KTX2 textures, modular Blender kits, Google Analytics.
  - Initial HTML: `6,548 B` pure client SPA (`221` chars visible text).
  - JS & CSS transfer: **`653.5 KB` gzipped** single main JS bundle (`/assets/index-BF0aHqAk.js`) + `47.9 KB` gzipped CSS.
  - Accessibility/fallback markers: **`0` `aria-*` attributes** in initial HTML, no `prefers-reduced-motion` in initial HTML, **`user-scalable=no, maximum-scale=1.0`** viewport lock (WCAG pinch-zoom violation), and a hard `<noscript>` wall (*"Enable JavaScript to play"*).
- **What Mechanic Delights:**
  - **Engineering-grade WebGL/WebGPU culling & rain optics:** 3.8 km city built from instanced modular kits with a **CPU-side software depth buffer** that culls 56–76% of occluded building instances before hitting the GPU, plus orthographic top-down depth mapping so rain particles never clip through roofs.
  - **Tactile driving feel:** Responsive arcade drift, nitro, traffic dodging, 50+ missions, and a synthwave radio.
- **What It Costs:**
  - **Heavy initial JS gate:** `653.5 KB` gzipped before anything interactive appears (>3x our `< 200 kB` critical HTML+JS budget).
  - **Zero DOM accessibility / recruiter path:** `0` ARIA attributes, pinch-zoom disabled via `user-scalable=no`, and an unreadable empty shell without JS.
  - **Neon-cyberpunk aesthetic:** Explicitly conflicts with `BRIEF_REFERENCE.md` §2 hard bans (no neon-cyberpunk clichés).
- **What We Will Do Differently in Karthic's Playtest Portfolio:**
  - **Borrow the culling & material discipline, reject the aesthetic and SPA wall:** Apply instancing, KTX2 compression, and CPU/frustum culling in our Overworld + *Thunder Warrior* / *Soccer Super Striker* / *Top of Tetris* toys, **but** keep `WebGLRenderer` as the primary unified code path (§9.1 / `DECISIONS.md`), split all 3D code behind dynamic `import()`, never set `user-scalable=no`, and render full SSR HTML first.
  - **Domain fit:** Use our racing/rubber-band insight cleanly in Karthic's **Systems Lab Rubber-Band Racer** instrument (`content/en/lab.json`) on a neutral drafting grid rather than a neon city.

---

### 4. Huxley Saga — Studio Freight

- **Creators & Recognition:** Studio Freight for Ben Mauro's sci-fi universe · Awwwards SOTD + Developer Award (26 Nov 2026).
- **URLs & Status:**
  - Live site: `https://www.huxleysaga.com` — **Verified Live (`HTTP/2 200`, Vercel)**
  - Listing: `https://www.awwwards.com/sites/huxley-saga` — **Verified Live (`HTTP/2 200`)**
- **Observed Technical Telemetry:**
  - Stack: Nuxt SSR (`/_nuxt/BzzpA6vP.js`), **Lenis** smooth scroll, **GSAP**, WebGL canvas layers, SVG masks (`SvgMask.css`), interactive world map (`Map.css`).
  - Initial HTML: `276,828 B` (`4,300` chars of real SSR lore/products/navigation copy, `47` preload/stylesheet links).
  - Entry JS transfer: **`192.3 KB` gzipped** (`BzzpA6vP.js`).
  - Accessibility/fallback markers: `34` `aria-*` attributes, `prefers-reduced-motion` check present; *however*, `<noscript>` activates `#no-js-screen { display: flex !important; }` showing *"Please enable JavaScript. This website requires JavaScript in order to work properly."*
- **What Mechanic Delights:**
  - **Pacing and scroll choreography:** Lenis + GSAP drive cinematic story-timeline progression, crisp SVG-mask reveals, and tactile product/lore cards without tearing the layout.
  - **SSR worldbuilding:** Full narrative copy (*Fury-7*, *The Oracle*, character rosters) exists in SSR HTML for SEO and instant readability once hydrated.
- **What It Costs:**
  - **No-JS overlay blocker:** Even though 4.3 KB of copy is in the SSR HTML, `#no-js-screen` visually covers the site when JavaScript fails or is disabled.
  - **Heavy asset preloading:** `47` `<link>` preloads/stylesheets and `276 KB` HTML shell weigh down initial parse on slower mobile connections.
  - **Scroll-driven spectacle vs agency:** Long promotional scroll sequences feel curated like a movie trailer rather than an interactive designer's playtest bench.
- **What We Will Do Differently in Karthic's Playtest Portfolio:**
  - **Adopt Studio Freight's Lenis + GSAP discipline without blocking `<noscript>`:** Use Lenis + GSAP ScrollTrigger for Overworld spline scrubbing and smooth transitions (`DESIGN.md` §5.3), but keep `<noscript>` as a clean banner pointing to `?mode=fast` — **never** an overlay blocking SSR content.
  - **Keep initial HTML lean:** Stream only what the route needs; avoid 47 upfront preloads so critical HTML + JS stays `< 200 kB` gzipped and interactive title loads in `< 3 s`.

---

### 5. Daniel In — Experimental Game Portfolio

- **Creator & Recognition:** Daniel In (`인예성`, Mobile Product Designer at NerdWallet) · Featured on One Page Love (*Experimental* + *Game* + *Portfolio* — closest conceptual sibling).
- **URLs & Status:**
  - Live site: `https://www.danielyesung.com/` — **Verified Live (`HTTP/2 200`, Vercel)**
  - Listing: `https://onepagelove.com/daniel-in` — **Verified Live (`HTTP/2 200`)**
- **Observed Technical Telemetry:**
  - Stack: Vite + React Three Fiber (`Fiber` confirmed in `/assets/index-B1ggT0Ew.js`), 3D isometric city scenes (Seoul, Seattle, Austin, New York), spatial audio, external font CDNs (`Figtree` via Google Fonts + `Pretendard` via jsDelivr).
  - Initial HTML: `10,152 B` pure client SPA (`124` chars visible text: city names + bio teaser).
  - Entry JS transfer: **`69.0 KB` gzipped** (`/assets/index-B1ggT0Ew.js`, which lazy-loads city 3D assets) + `11.4 KB` gzipped app CSS.
  - Accessibility/fallback markers: Only `2` `aria-*` attributes in initial HTML, `0` `<noscript>` tags, `prefers-reduced-motion` present in bundled styles/logic.
- **What Mechanic Delights:**
  - **Tap-or-drag isometric world exploration:** Each city where Daniel lived becomes a compact, charming diorama with red location pins anchoring case studies and playful ambient easter eggs (a skateboard-riding pizza rat).
  - **Low entry chunk cost:** Keeps the initial Vite entry bundle at `69 KB` gzipped by deferring heavy 3D diorama loads.
- **What It Costs:**
  - **Zero SSR case-study visibility:** With only 124 characters in initial HTML and no `<noscript>` or `/work` HTML index, search crawlers, screen readers, and no-WebGL recruiters get almost nothing before full R3F boot and pin hunting.
  - **Pin-hunting friction:** Case studies live inside the 3D cities as spatial markers — delightful for explorers, frustrating for a hiring lead checking 3 projects in 25 seconds.
  - **External CDN font dependencies:** Relies on Google Fonts + jsDelivr round-trips rather than self-hosted WOFF2.
- **What We Will Do Differently in Karthic's Playtest Portfolio:**
  - **Keep Daniel In's lazy chunking + spatial easter-egg charm, fix the architecture:** Self-host all WOFF2 fonts (`Bricolage Grotesque`, `Fragment Mono`, `IBM Plex Sans`, `Silkscreen`), pair our 3D Overworld with a mandatory parallel DOM destination list (`aria-hidden` canvas + `/work` SSR grid + `/` or `Tab` Fast Travel), and add a dedicated `?mode=fast` Recruiter Mode so zero pins ever have to be hunted.

---

## Part 2: Secondary Scan (Awwwards & One Page Love `Game` List)

### A. Awwwards / 3D & Interactive Game Sites (9 References)

| # | Reference & Creator | Live / Listing URL & Status | What Mechanic Delights | What It Costs | What We Do Differently |
|---|---|---|---|---|---|
| 6 | **Ghost Crew** (Ferayna / Georgi Valkov) | `https://ghostcrew.ferayna.com/` — **Verified Live (`200`)** · [Awwwards](https://www.awwwards.com/sites/ghost-crew) (`200`) | "A two-second pit stop where only the tools and gloves move" — razor-sharp micro-storytelling focused on a tiny high-precision physical ritual in Three.js. | `109` chars visible SSR text, `0` `<noscript>`, `2` ARIA attrs, no `prefers-reduced-motion` in initial HTML; pure vignette with no content fallback. | Capture that surgical 2-second mechanical clarity in each of our 8 toys (e.g., *Thunder Warrior* ricochet, *Teli x Pot* mouth warp) while wrapping every toy in full SSR case-study modules. |
| 7 | **Paradox** (thomasjt) | **Listing-only** via Awwwards metadata (`"Load the tape and play"` C64 Phaser shoot-'em-up). *Note:* `awwwards.com/sites/paradox` (`200`) resolves to an unrelated Spanish clinic (`http://paradox.org.es/`); `awwwards.com/val/paradox` returned `404`. | Authentic 3x integer-scaled hand-painted pixel art (Aseprite/Tiled + Phaser) and instant retro arcade framing. | Explicit desktop/laptop-only constraint ("as in 1985"); broken/colliding slug routing makes long-term archival fragile. | Never gate mobile out: every Karthic toy works on touch (`>= 44px` controls) or degrades cleanly to a recorded video / 2D canvas view, with canonical Next.js URLs. |
| 8 | **Lantern Valley** (Anderson Mancini) | `https://lanternvalley.vercel.app/` — **Verified Live (`200`)** · [Awwwards](https://www.awwwards.com/sites/lantern-valley) | Cozy miniature 3D valley (tilt-shift optics, stylized day-to-night lighting, relighting lanterns) showing how Three.js/WebGPU handles warm, non-cyberpunk worlds. | `119` chars visible HTML, `0` ARIA attrs, `0` `<noscript>`, no `prefers-reduced-motion` in initial HTML; SPA-only game shell. | Use a similarly warm, cohesive atmospheric shift for our **Gray-box -> Textured** spatial paint reveal (no neon clichés), while keeping full semantic DOM and Calm Mode controls. |
| 9 | **A Goose Tale** (Mike Fernandez) | `https://agoosetale.com/` — **Verified Live (`200`)** · [Awwwards](https://www.awwwards.com/sites/a-goose-tale) (`200`) | Clear single-hook objective ("guide a brave little gander... armed with only his torch") with dynamic WebGPU/TSL torch lighting driving both mood and gameplay. | `68` chars visible HTML (`4` ARIA attrs, `1` `<noscript>`), heavy initial WebGPU/Three.js scene setup before play begins. | Use light/paint reveal as gameplay feedback too — touching gray-box zones paints them into their 4-color world palette — without making the canvas a prerequisite to browse `/work`. |
| 10 | **Broadside 2037 — Avatar Studio** (VectorMeldrew) | `https://broadside2037.com/` — **Verified Live (`200`)** · [Awwwards](https://www.awwwards.com/sites/broadside-2037-avatar-studio) (`200`; `/sites/broadside-2037` is `404`) | On-device face tracking driving 3D anime characters inside a wider lore & CC0 asset ecosystem; strong HTML accessibility (`157` ARIA attrs, `5,138` chars SSR text, `2` `<noscript>`). | Webcam/ML inference is high-permission and CPU/battery intensive, creating drop-off for casual visitors. | Keep Karthic's interactive toys zero-permission (mouse, touch, keyboard, optional Gamepad API only) while matching Broadside's strong HTML accessibility (`157` ARIA landmarks/labels). |
| 11 | **Endurance Racing** (Anderson Mancini) | `https://endurance-racing.vercel.app/` — **Verified Live (`200`)** · [Awwwards](https://www.awwwards.com/sites/endurance-racing) | **Echo Mode** (past laps rendered as ghosts/holograms) and classical radio contrast against rain-soaked GT3 racing in WebGPU/Three.js. | `212` chars visible HTML, `0` ARIA attrs, `1` `<noscript>` block; GPU-heavy shader/rain pipeline. | Borrow the **ghost/replay insight** for our *Systems Lab* (`rubber-band-racer` showing player vs AI rubber-band catch-up curve) and Playtest Report telemetry, gated by our Adaptive Quality Manager. |
| 12 | **Strike Drive** (Ben Ryan) | `https://strikedrive.xyz/` — **Verified Live (`200`)** · [Awwwards](https://www.awwwards.com/sites/strike-drive) | **Drivable data-visualization map** where live metrics physically move 3D monuments along dirt roads between districts, paired with solid HTML parity (`2,563` chars text, `62` ARIA attrs, `1` `<noscript>`). | Real-time market/multiplayer polling + 3D terrain increases JS/network churn if not throttled when tab is hidden. | Directly validates our **Overworld + Systems Lab** link: surface live tuning numbers as physical 3D world callouts (1 m grid, ruler ticks, `Design note` hotspots) while pausing `rAF` on `document.hidden`. |
| 13 | **Antonio Scirica — My 3D Studio** | `https://www.antonioscirica.com/` — **Verified Live (`200`)** · [Awwwards](https://www.awwwards.com/sites/antonio-sicirca-my-3d-studio) (`200`; `/val/...` is `404`) | Classic "interactive 3D room" where a playable piano, race track, and live screens turn portfolio items into tactile room props (`2,212` chars SSR text, `1` `<noscript>`). | Only `1` ARIA attribute in sampled HTML; "room of props" is an overused WebGL portfolio trope that obscures system-level design thinking. | Reject the "designer's bedroom/desk" trope completely; instead show Karthic's actual game levels as **gray-box blockouts with in-scene technical monitors** (`SOURCE // 01`) and live rule switches. |
| 14 | **Georgi Valkov** | `https://koigeorgi.com/` — **Verified Live (`200`)** · [Awwwards](https://www.awwwards.com/sites/georgi-valkov) | First-person walk-through research facility ("keeps Georgi Valkov on file") displaying work on corridor screens (`540` chars text, `12` ARIA attrs). | `18` `<script>` tags, `0` `<noscript>` fallback; first-person corridor walking can feel slow/disorienting on trackpads and mobile without fast-travel. | Include **Fast Travel (`/` or `Tab`)** + mandatory DOM destination list alongside our spline Overworld walk so no visitor ever has to "walk down a hallway" to reach a project. |

---

### B. One Page Love `Game` List (7 References)

| # | Reference | Live / OPL URL & Status | What Mechanic Delights | What It Costs | What We Do Differently |
|---|---|---|---|---|---|
| 15 | **Beige Force** | `https://beigeforce.com/` — **Verified Live (`200`)** · [OPL](https://onepagelove.com/beige-force) (`200`) | Sharp satirical premise ("battle bland beige hospitality design") executed in `17.5 KB` HTML + `~22 KB` gzipped JS (`main-o9fQrAqN.js`), `3,847` chars readable copy, `17` ARIA attrs. | Niche pixel-grid aesthetic limits typography legibility if overused for long technical case studies. | Mirror its punchy copy voice and sub-25 KB toy footprint, while keeping `IBM Plex Sans` (`>= 16px`, `65ch` max measure) for serious case-study reading and reserving `Silkscreen` pixel type strictly for rare badges. |
| 16 | **Triple Kingdom** (Peter Hinton) | `https://peterhintondesign.co.uk/triple-kingdom/` — **Verified Live (`200`)** · [OPL](https://onepagelove.com/triple-kingdom) (`200`) | Scroll-triggered testimonial/rating animations that match the match-and-merge city-builder mechanic without hijacking native scroll (`18.5 KB` HTML, `2,504` chars text, `18` ARIA attrs). | Single marketing landing page; lacks interactive sandbox mechanics on the page itself. | Pair clean, non-blocking scroll storytelling on `/work/[slug]` with an actual interactive toy + Design X-ray switch so fellow designers can poke the rules directly. |
| 17 | **Cibby** (Michael Flarup) | `https://cibby.app` — **Verified Live (`200`)** · [OPL](https://onepagelove.com/cibby) (`200`) | Tactile Three.js 3D game shelf with moving covers and crisp teaser video, backed by **`9,738` chars** of clean SSR HTML, `45` ARIA attrs, and `prefers-reduced-motion` support. | Heavy `200.8 KB` initial HTML document for a pre-launch teaser; no `<noscript>` notice for the 3D shelf widget. | Match Cibby's `prefers-reduced-motion` + rich SSR HTML parity while framing Karthic's media inside **0px-radius in-scene monitors** (`DESIGN.md` §4.2) rather than physical retail boxes. |
| 18 | **The Unholy Project** (Xebra Lab) | `https://theunholyproject.com` — **Verified Live (`200`)** · [OPL](https://onepagelove.com/the-unholy-project) (`200`) | Clever **bright/calm vs dark/scary state toggle** on the landing page that lets visitors choose their reveal intensity (`25` ARIA attrs, `2` `<noscript>`). | Built in Framer (`220.7 KB` HTML); marketing teaser with no playable mechanic. | Our **Dark Experience vs High-Contrast Light Recruiter Mode** + **Design X-ray (`Final` / `Blockout` / `Systems` / `Numbers`)** turns that state-toggle delight into a genuinely useful inspection tool. |
| 19 | **Game Changers** (Game Changers Ventures) | `https://gcventures.vc/` — **Unreachable** (`DNS lookup failed: nodename nor servname provided`) · **Listing-only** via [OPL](https://onepagelove.com/game-changers) (`200`) | Per OPL listing, clean WordPress one-pager organizing gaming/sports/entertainment portfolio pillars. | Live domain currently dead/offline; zero interactive game craft beyond corporate brochure layout. | Never depend on external/fragile domains or brochure templates; self-host fonts, PDF résumé, and static-ready Next.js routes so the portfolio stays fast and resilient. |
| 20 | **Assassin's Creed Mirage** (Webflow, One BrandingPro) | `https://assassins-creed-mirage-one.webflow.io/` — **Verified Live (`200`)** · [OPL](https://onepagelove.com/assassins-creed-mirage) (`200`) | Thematic environmental props (maps, flags, textures, flames) sustaining a long-scrolling narrative (`7,188` chars text). | **`16` external scripts**, **`0` ARIA attributes**, `0` `<noscript>`, heavy Webflow bloat. | Keep external script dependencies near zero (no Webflow runtime), enforce WCAG 2.2 AA ARIA semantics across every section, and keep DOM/canvas budgets strictly capped. |
| 21 | **Sixtep** (Tyler Finck) | `https://sixtep.com/` — **Verified Live (`200`)** · [OPL](https://onepagelove.com/sixtep) (`200`) | Conversational, zero-jargon onboarding explaining game rules in seconds with clear diagrams and immediate playability (`2,660` chars text, `27` ARIA attrs, only `2` scripts). | Simple 2D word-game landing layout without spatial depth or systems instrumentation. | Apply Sixtep's **rules-in-five-seconds** copy clarity to Karthic's 8 toys and 5 Systems Lab instruments so every visitor understands the constraint before touching a slider. |

---

## Part 3: Cross-Cutting Synthesis -> Phase 3 & Phase 4 Architecture

| Pattern Observed Across §3.5 | Pitfall to Avoid (Real Failure Mode) | Concrete Architecture Decision for Karthic's Playtest (Phase 3 & 4) |
|---|---|---|
| **Gated content & empty SSR shells** (*One Shot*, *Night Drive*, *Daniel In*, *Lantern Valley*, *A Goose Tale*) | `68–542` chars of HTML before JS/WebGL boots; recruiters and screen readers hit a blank wall or mandatory mini-game. | **Phase 3 (P0):** Build every route (`/`, `/work`, `/work/[slug]`, `/lab`, `/about`, `/art`, `/playing`, `/contact`) as full SSR HTML in Next.js App Router first. Include `?mode=fast` (High-Contrast Light Recruiter Mode) + `<noscript>` redirect + mandatory `aria-hidden` on canvas with a parallel DOM destination list. |
| **Bundle bloat before first interaction** (*Night Drive* `653.5 KB` gz, *One Shot* `214.8 KB` gz, *Mirage* 16 scripts) | Exceeds `< 200 kB` critical JS budget and stalls `< 3 s` interactive title target on mid-range laptops. | **Phase 3/4:** Follow *Andy Reff* (`47.8 KB` gz) and *Daniel In* (`69.0 KB` gz entry) by dynamically `import()`-ing R3F/Three.js, toys, and Systems Lab instruments after the SSR DOM shell and Boot Calibration screen render. Self-host all 4 WOFF2 fonts (`DESIGN.md` §3). |
| **First-time control confusion** (*One Shot* fighting combos, *Georgi Valkov* corridor walking) | Visitors bounce in <15s if they don't know what to click/press or how to jump straight to work. | **Phase 4 (P1):** Adopt *Andy Reff*'s immediate `"Skip to portfolio"` escape hatch + 3-word inline prompt + *Sixtep*'s 5-second rule clarity. Use generic device-adaptive input glyphs (`DESIGN.md` §4.2) and persistent Fast Travel (`/` or `Tab`). |
| **Accessibility regressions in 3D showcases** (*Night Drive* `user-scalable=no` & `0` ARIA; most WebGL SPAs skip `prefers-reduced-motion`) | Locks out keyboard/AT users, causes motion discomfort, or freezes low-end laptops/phones. | **Phase 3/4:** Implement the **Adaptive Quality Manager** (`Off` / `Low` / `Medium` / `High` / `Ultra` in `DESIGN.md` §6) with a real 60-frame boot benchmark, `prefers-reduced-motion` + **Calm Mode** upfront, `visibilitychange` loop pause, `webglcontextlost` recovery to `Off` mode, and `>= 44px` touch targets. |
| **GPU/scene scalability tricks** (*Night Drive* CPU depth culling & instancing, *Endurance* ghost replay, *Strike Drive* live world data) | Naive draw calls or un-disposed geometries blow mobile frame budgets (`30–60 fps`). | **Phase 4 (P1):** Use instanced meshes + KTX2 textures + pre-allocated `Vector3`/`Matrix4` pools (zero `useFrame` allocations) + strict chunk `.dispose()` (`DESIGN.md` §6). Channel *Endurance*'s ghost replay and *Strike Drive*'s live data into our **5 Systems Lab instruments** and **Editor Viewport — Spatial Paint Reveal** (`DECISIONS.md`). |
| **Premise & aesthetic originality** (*One Shot* cartridge/beat-'em-up, *Antonio Scirica* 3D desk, *Night Drive* neon) | Cloned tropes dilute Karthic's identity as a systems-first game designer and violate §2 hard bans. | **Phase 3/4:** Enforce **No Cloning** across all 8 toys and the Overworld: matte clay-concrete blockout (`1.0 m` grid) -> per-world 4-color texture pass, 0px-radius in-scene monitors (`SOURCE // 01`), **Illustrative** badges on client toys (*Thunder Warrior*, *Soccer Super Striker*), and **Design X-ray** (`Final` / `Blockout` / `Systems` / `Numbers`). |
