# Karthic Chandran — Game Design Portfolio: Master Brief Reference

> Source: Master build brief PDF (13 December 2026, 23 pages).
> Single source of truth for all swarm workers. Zero fabrication permitted.

---

## §0. How to Use This Brief

1. **Precedence:** This brief beats skill defaults, which beat your own taste. If a skill's default clashes with a hard constraint here, the constraint wins. Log the conflict in `docs/DECISIONS.md`.
2. **No fabrication:** Never invent metrics, quotes, ship dates, team sizes, awards, or game abilities. Anything not stated in §3 is unknown. Mark it `[[NEEDS: ...]]` in the content files and list it in `docs/CONTENT_GAPS.md`. Build with the real content that exists.
3. **Ask once, then proceed:** Collect every question from §13 into a single message to the owner, then continue with placeholders. Do not block on answers.
4. **Work in phases (§12):** End each phase with a short status note: what shipped, what is unverified, what you would change.
5. **Measure, don't claim:** Every performance or accessibility claim needs a measured number saved in `docs/PERF.md` (frame times, Lighthouse, GPU memory from `renderer.info`).
6. **Skills are tools, not authors:** The five skills in §12 shape *how* you build. The concept, content, and constraints come from this brief.

---

## §1. Mission

- **One-line pitch:** A portfolio that behaves like a playtest. The visitor is the player, Karthic is the designer, and every project is a toy you can touch before you read a word about it.
- **Who:** Karthic Chandran, Game Designer, based in Bangalore (per his résumé). Two years inside Playshifu / Terrabyte Technologies shipping mobile 3D games, a Master of Design in Digital Game Design from NID, an engineering degree from NIT Calicut, and a habit of playing a great many games.
- **Audience (priority order):**
  1. Studio recruiters and design leads, who decide in 20–30 seconds whether to keep reading.
  2. Fellow designers, who will poke at the systems and judge his thinking.
  3. Gamers and peers, who will play with the site and share it.
- **Three jobs the site must do:**
  - **Get him hired:** Résumé, three strongest projects, and contact reachable in under 30 seconds *without playing anything*.
  - **Prove systems thinking:** Show how he thinks (loops, economies, AI, difficulty, progression), not only what he made.
  - **Show he is a player:** Taste, references, and play culture are part of the pitch.
- **The feeling:** This person designs experiences with rules, and the site is one of them.

---

## §2. Hard Constraints

- **No visual inheritance:** Nothing from the existing Framer site's look: no layout, palette, type, image composition, or motion. Reuse only its words and metadata (§3) and Karthic's own project media, obtained properly. Download originals from his Behance, itch.io, and YouTube with his permission. **Never hotlink the Framer CDN.**
- **No cloning:** Study the inspiration sites for mechanics and craft, never reproduce them. In particular, **do not reuse the cartridge or beat-'em-up premise** of the playable portfolios listed in §3.5.
- **Content is never gated behind play:** Everything important exists as real HTML with real URLs, readable without WebGL. A visible **Recruiter mode** skips every flourish.
- **GPU-hungry, never reckless:** Push the GPU hard on capable hardware through quality tiers. Degrade gracefully. Never freeze a laptop or drain a phone.
- **No AI-slop signatures:**
  - Purple-to-blue gradients
  - Glassmorphism card stacks
  - Generic bento grids
  - Inter / Roboto / Space Grotesk as the hero face
  - Neon-cyberpunk cliché
  - Emoji as icons
  - Floating 3D blobs
  - Fake testimonials
  - Lorem ipsum
  - Copy like `elevate`, `seamless`, `unleash`, `passionate`, `cutting-edge`, `synergy`
- **Client IP:** *Thunder Warrior* and *Soccer Super Striker* are client work. Use only publicly released material. Recreate mechanics as **illustrative toys** with invented values, never proprietary values, art, or code, and label them as **Illustrative**.
- **Licensing:** Original or properly licensed assets, fonts, and audio only. Keep `docs/LICENSES.md`.
- **Language:** Ship in English. Keep the structure i18n-ready (he speaks English, Hindi, Malayalam, and Tamil).

---

## §3. Research Findings (Verbatim Real Facts)

### §3.1 Résumé Facts
- **Name / role:** Karthic Chandran, Game Designer.
- **Location:** Bangalore.
- **Contact:** `karthicchandran33@gmail.com` · `09400549107` (`+91 94005 49107`).
  - Note from §6.10: Recommend showing email and LinkedIn publicly and keeping phone number in the résumé PDF only (spam risk), pending confirmation from Karthic.
- **Links:** `karthicc.itch.io` · `linkedin.com/in/karthic-chandran` · old portfolio at `karthicchandrane.framer.website`.
- **Skills:**
  - Game production: level design, narrative design, game design documentation, economy design, game design principles.
  - Engines: Unity, Unreal.
  - Programming: Shader Graph, C#, visual scripting.
  - Software: Adobe CC, Figma, Blender, Notion, Google Docs/Slides, GitHub.
  - Languages: English, Hindi, Malayalam, Tamil.
- **Experience 1:** Game Designer, Terrabyte Technologies Pvt Ltd (Playshifu), Bangalore, Dec 2023 – Jul 2025.
  - Mobile 3D games across sports, racing, roguelike, casual, and AR genres for children and teens, on the Terra platform.
  - End-to-end design across several titles: core mechanics, controls, level progression, AI behaviours, combat, multiplayer, and in-game economies.
  - Built spline-based track systems, roguelike progression systems, and AI rubber-banding for racing.
  - Wrote design documents and worked with engineers, artists, and external agencies.
  - Contributed to Terra's custom 3D engine, instant build system, and UGC logic tools.
  - Improved retention, completion rate, and session time (no figures given).
- **Experience 2:** Game Design Intern, Playshifu, Jun – Dec 2023.
  - Obby, puzzle, and educational mobile games for ages 6–13.
  - Kid-friendly levels and loops around onboarding, difficulty balancing, and learning curves.
  - Playtesting, behaviour analysis, and iteration.
  - Supported production with GDDs, shaders, VFX, and audio integration.
- **Education:**
  - M.Des Digital Game Design, NID Bengaluru, 2021–2024 (graduation project: *Designing Multiplayer Games where Fun and Cognitive Growth Unite*).
  - B.Tech Production Engineering, NIT Calicut, 2016–2020 (graduation project: *Bio-degradable Implants in Orthopedic Fixation*).
- **Awards:**
  - Xbox Game Studios Game Camp (Asia): recognised for developing and pitching a game.
  - 3rd prize, BYOG 2022 game jam by IGDC, for *Press Start to Play*.
- **Old-site tagline (his words):** "Game Designer specialising in gameplay, systems and level design, with experience shipping 10+ 3D games across multiple genres."
- **Positioning edge (not copy):** A systems-first designer who ships, who can talk to engineers (C#, shaders, engine tooling), who understands young audiences and learning curves, and who has an engineering background. Lead with systems, not with generic "passion for games".

### §3.2 Existing Portfolio Content Inventory (Words and Links Only)
- Pages: Home, Projects (`/project`), Arts (`/arts`), Contact (`/contact`), plus one project page (`/rootinlove`).
- Home: heading `karthic / Game designer`, tagline above, résumé link (Google Drive — host PDF locally on new site), `Recent Works` strip, itch.io + LinkedIn links.
- Projects page groups work into: Client Projects, Personal Projects, Game Jam Projects.
- Arts page: two Behance links:
  - 3D Models: `https://behance.net/gallery/157767925`
  - Stop Motion: `https://behance.net/gallery/157743783`
- Contact page: "Let's get in touch. Feel free to both ask questions and send business inquiries." Name / email / message form.
- Root In Love page: 16 images and GIFs plus a YouTube video (ID `fnwV7gF-YgM`). Obtain originals from Karthic.

### §3.3 Project Dossier (Suggested Hub Order: Strongest & Most Shipped First)

1. **Thunder Warrior** (`thunder-warrior`)
   - Track: Client
   - What it is: Third-person roguelike with throwing-based combat, procedural power-ups, multi-phase boss encounters
   - Disciplines tagged: Level, Combat, System, Economy, Narrative (fix duplicate "System Design" from old site)
   - Where it lives: Android, iOS · Behance `238806049`
   - Toy concept: Flick to throw a projectile that ricochets and chains between enemy silhouettes. A power-up roulette deals three random cards. A boss bar changes "phase" with a visible rule change. (Must be labelled **Illustrative**, invented values only.)

2. **Soccer Super Striker** (`soccer-super-striker`)
   - Track: Client
   - What it is: Casual football: pass, shoot, outplay smart AI teammates and opponents, with dynamic formations and star-based challenges
   - Disciplines tagged: Level, AI, System, Narrative (fix "Ai Design" typo)
   - Where it lives: Android, iOS · Behance `238110815`
   - Toy concept: A GPU-instanced squad that re-forms between formations on click. Pass lines and AI "intent" arrows drawn live. (Must be labelled **Illustrative**, invented values only.)

3. **Teli x Pot** (`teli-x-pot`)
   - Track: Personal
   - What it is: Co-op puzzle game. Projectiles teleport between the players' mouths and change properties by player and level
   - Disciplines tagged: Level, Combat, Puzzle · Developer (fix "Devloper" typo)
   - Where it lives: Behance `211227305`
   - Toy concept: Two mouths on screen. Fire into one, it exits the other and mutates. Two-player with mouse + gamepad or two gamepads. (Build interaction shell; mark exact property mutation rules `[[NEEDS]]`.)

4. **Root In Love** (`root-in-love`)
   - Track: Jam
   - What it is: 2D point-and-click: grow a root to connect with dying plants while managing water and collecting nutrients to level up
   - Disciplines tagged: Core gameplay, Balancing, System, Gameplay
   - Where it lives: Own page on old site · YouTube `fnwV7gF-YgM`
   - Toy concept: A GPU-grown root follows the cursor. Water drains, nutrient orbs refill, connected plants bloom. An economy curve plots beside it.

5. **Bone Voyage** (`bone-voyage`)
   - Track: Jam
   - What it is: 2.5D puzzle platformer where modifiable body parts let you explore in different ways, set in a humorous hell
   - Disciplines tagged: Level, Boss, Gameplay
   - Where it lives: Behance `207379233`
   - Toy concept: A skeleton assembler: swap parts and the same obstacle changes meaning. Real parts and abilities `[[NEEDS]]` from Karthic.

6. **Press Start to Play** (`press-start-to-play`)
   - Track: Jam (BYOG 2022, 3rd prize)
   - What it is: Built in a 48-hour jam. Opens with a quote of what you obviously should do, then twists it into comedy
   - Disciplines tagged: Level, System, Gameplay
   - Where it lives: Behance `158962211`
   - Toy concept: The site's own title screen is this project's toy: obey the instruction and the site subverts it. Get the real twist from Karthic (`[[NEEDS]]`) so the homage is faithful.

7. **Top of Tetris** (`top-of-tetris`)
   - Track: Jam (BYOG 2025)
   - What it is: Puzzle adventure: run and jump through the caves of Tetris Land
   - Disciplines tagged: Level, Puzzle, Narrative, Core gameplay
   - Where it lives: itch.io · `sangeeth.itch.io/byog-2025` (teammate's page — confirm credit & Karthic's exact role)
   - Toy concept: A falling-tetromino cave (instanced, physics). Rotate pieces to bridge a gap for a tiny runner.

8. **Moon is Cheese** (`moon-is-cheese`)
   - Track: Personal
   - What it is: 2D platform fantasy adventure: exploration, collecting keys, backtracking to once-inaccessible areas, a small kid as protagonist
   - Disciplines tagged: Level, Narrative · Developer (fix "Devloper" typo)
   - Where it lives: Behance `158070871`
   - Toy concept: A procedurally holed (SDF) cheese moon. Grab a key, return to a locked area, and the backtracking loop becomes visible.

### §3.4 Problems Found in Old Content (Fix All)
- "System Design" listed twice on Thunder Warrior.
- "Soccer Super Strike" (heading) vs "Soccer Super Striker" (URL/body) disagree (`[[NEEDS: confirm official spelling]]`).
- Tag typos: `Devloper` -> `Developer`, `Ai Design` -> `AI Design`.
- Page title reads `Porfolio` -> fix all titles/descriptions.
- Contact copy says `inquries` -> `inquiries`.
- Contact links pointed to `example@example.com` and `123456789` -> use real email (`karthicchandran33@gmail.com`) and real links.
- Jam projects show `Play` label when linking to Behance case studies -> label honestly (`Play` / `Watch` / `Read`, mark unconfirmed as `[[NEEDS]]`).
- Top of Tetris links to teammate's itch.io (`sangeeth.itch.io/byog-2025`) -> confirm credit & Karthic's exact role (`[[NEEDS]]`).
- Missing case-study fields across all 8 projects: role, team size, duration, engine, status, problem, iteration story, outcome (§6.5).
- Résumé is a Google Drive link -> host PDF locally on the new site (`[[NEEDS: résumé PDF file]]`).

### §3.5 Inspiration Research List (Open Live -> `docs/REFERENCES.md`)
- Awwwards Nominees / SOTD (Dec 2026):
  - *One Shot: A Playable Portfolio* (Sujan Khadgi, 6 Dec 2026) — Three.js, Next.js, Canvas API, sound. Do NOT copy cartridge or beat-'em-up premise, never make play mandatory.
  - *Andy Reff: A Portfolio You Can Play* — study first-time guidance.
  - *Night Drive Racing Game* (`threejspunk.com`, SOTD + Developer Award 21 Nov 2026).
  - *Huxley Saga* (Studio Freight, SOTD + Developer Award 26 Nov 2026).
  - Scan also: Ghost Crew, Paradox, Lantern Valley, A Goose Tale, Broadside 2037, Endurance Racing, Strike Drive, Antonio Scirica's 3D studio, Georgi Valkov.
- One Page Love `Game` list:
  - *Daniel In* (Experimental + Game + Portfolio — closest sibling), Beige Force, Triple Kingdom, Cibby, The Unholy Project, Game Changers, Assassin's Creed Mirage (Webflow), Sixtep.

---

## §4. Creative Concept: THE PLAYTEST

- **Metaphor:** The visitor is a playtester. Karthic is the designer observing, tuning, and iterating. A quiet on-screen HUD shows session telemetry (time, areas explored, interactions), kept strictly local to the visitor's browser. At the end the visitor gets a playful **Playtest Report** describing how they played.
- **Visual premise: Blockout -> Texture pass.** World begins as clean gray-box blockout with measurement overlays. Visitor's attention and input paint it into finished, coloured worlds (GPU-painted reveal mask). Neutral world, one debug accent used as information, and each project world earns its own colour when touched.
- **Test for every moment:** *What does this reveal about how Karthic designs?* If it reveals nothing, cut it.
- **8 Signature Moments:**
  1. Boot / calibration (player capsule drops onto measurement grid, 60-frame GPU benchmark picks tier, choose Graphics: Auto/High/Low, Calm mode, Recruiter mode).
  2. Title screen: PRESS START (any key/click/tap/gamepad begins; device-adaptive generic glyphs; crosshair reads world coordinates in HUD).
  3. Overworld (scroll/drag/WASD/arrows/left stick/swipe along spline through blockout level; 8 worlds in gray-box -> proximity triggers radial texture pass; subtle environmental storytelling: rubber-band tether, spline track, economy faucet-and-sink pipe; Fast travel via `/` or `Tab`; mandatory parallel DOM list of destinations).
  4. Toy-first project worlds (understood <5s, delightful <30s, never required; 1 `Design note` hotspot; `Illustrative` label for client work; tier-aware + recorded-video fallback; mouse/touch/keyboard/gamepad; visible `Open case study` button).
  5. Design X-ray (`Final` <-> `Blockout` <-> `Systems` <-> `Numbers` layer switch on case studies, 3D where toy lives + image toggle elsewhere).
  6. Systems Lab (5 interactive instruments with sliders, live chart, exportable JSON, two-line Karthic caption slot).
  7. Save File (About / résumé as quest log, origin story, tech-tree, dialogue options, achievements; plain scannable true text + hosted PDF & HTML résumé).
  8. Continue? (Contact screen as non-blocking game-over continue countdown).
- **Persistent Pause Menu (`Esc` or `Start`):** Tabs for Graphics, Sound, Motion, Controls, Access (Recruiter mode, high contrast, readable font), Fast travel, Résumé download.

---

## §5. Information Architecture

| Route | Name | Purpose |
|---|---|---|
| `/` | Boot -> Title -> Overworld | Main playtest experience; Fast-travel always one key away |
| `/work` | Level Select | Accessible grid/list of all 8 projects; recruiter-friendly index |
| `/work/[slug]` | Case study x8 | Real, linkable, SEO-able pages with toy + full write-up |
| `/lab` | Systems Lab | Interactive design instruments + Playtest Report |
| `/about` | Save File | Bio, experience, education, awards, skills, languages, résumé |
| `/art` | Art | 3D models & stop-motion (linking out to Behance) |
| `/playing` | Player Profile | Now playing (<=3), Hall of Fame (top 10), genre radar, Design lessons I stole, controller, timeline |
| `/contact` | Continue? | Working form + direct links + one-click email copy |
| `/404` | Level not found | Playful dead end with way back |
| `?mode=fast` | Recruiter mode | Same content, no WebGL, no intro, instant. Offered in Pause menu & first load |

---

## §6. Experience Specification Highlights

- **§6.1 Boot & Calibration:** Real asset streaming, no fake progress bar. 60-frame GPU benchmark selects tier (`Ultra`/`High`/`Medium`/`Low`/`Off`). Offer Calm mode (no flashes, minimal motion) + Recruiter mode upfront on first screen. Respect `prefers-reduced-motion` and `Save-Data`. Target <3s to interactive title on mid laptop on fast 4G.
- **§6.5 Case Study Template (10 modules, optional only when content unknown):**
  1. Snapshot (role, team size, duration, engine, platform, status, release date, links)
  2. The problem (1–2 sentences)
  3. Pillars (<=3)
  4. Core loop (animated drawn diagram, not screenshot)
  5. Systems (2–3 owned systems + interactive instrument where possible)
  6. Levels (blockout -> final with Design X-ray)
  7. Numbers (approved balancing tables/curves only)
  8. Iteration log (what playtests taught & changed)
  9. Outcome and what I'd change
  10. Credits and links (Play/Watch/Read truthfully)
- **§6.6 Systems Lab:** Priority instruments: (1) Rubber-band racer, (2) Economy faucet/sink, (3) Difficulty vs. skill, (4) Spline track builder, (5) Formation and intent sandbox. Plus Playtest Report (archetypes: Mapper, Tinkerer, Speedrunner, Completionist, Reader) stored locally, shareable as user-generated image.
- **§6.9 Player Profile:** Data in `content/playing.json`. Never invent games. Ship tasteful empty state + dev-only fixture flagged `DEV ONLY`.
- **§6.12 Achievements:** ~20 achievements (1/3 hidden), Xbox-style toast without console branding, stored locally, polite ARIA live region, never steal focus. Draft names: *Skipped the tutorial*, *Read the patch notes*, *Sequence break*, *Backtracking*, *Rubber band*, *Third place, first try*, *Co-op required*, *Missing texture*.

---

## §7. Visual Identity Direction

- **Starting Palette:**
  - Ink `#0C0D10`, Slate `#1A1C22`, Concrete `#8A8F98`, Chalk `#E9E7E1`
  - Debug lime `#C6F432` (measurements, focus, HUD info)
  - Missing-texture magenta `#FF2BD6` (rare only: errors, achievements, easter eggs)
  - Per-world 4-colour palette revealed on texturing.
- **Themes:** Dark by default for the experience. Recruiter mode honours `prefers-color-scheme` and offers a high-contrast light theme (4.5:1+ contrast).
- **Type (3 roles, self-hosted variable fonts + MSDF in WebGL):**
  - Display face with personality (e.g., `Bricolage Grotesque` shortlisted & tested)
  - Technical monospace for HUD/measurements/tabular numerals (e.g., `Fragment Mono` shortlisted & tested)
  - Optional pixel/bitmap face sparingly for retro moments (e.g., `Chakra Petch` or pixel face)
  - Plus clean readable body / `Readable` system-font option.
- **Materials & Layout:** Matte clay-concrete PBR with subtle noise + edge-outline pass; 8-pt DOM grid echoing world grid; corner brackets, crosshair, ruler ticks as functional chrome. **No decorative gradients.** Custom SVG icons (no emoji). Real screenshots/GIFs/videos shown as in-scene monitors or video textures, never generic card thumbnails.
- **Sound:** Opt-in, muted until first gesture. Web Audio UI sounds + per-world ambience + spatial mixing + captions for speech + gamepad rumble.

---

## §8. Motion Language (Emil Kowalski Baseline)

- Four tiers: Ambient, Responsive, Narrative, Spectacle (<=3/visit).
- Custom easing & spring tokens defined once in `DESIGN.md` (`ease-out-strong`, `ease-in-out-smooth`, `spring-snappy`, `spring-soft`). Never ship browser defaults.
- Durations: UI 120–220ms, panels <=300ms, world/page transitions 600–1200ms skippable. Nothing blocks input >400ms unless skippable cinematic.
- Properties: `transform`, `opacity`, `clip-path`, shader uniforms. Never animate layout; `filter` sparingly.
- Entrances: start near `scale(0.92–0.96)` + opacity, transform-origin from trigger. Never `scale(0)`.
- Interruptible: retarget in flight, no animation locks, prefer transitions over keyframes for toggles.
- High-frequency actions: don't over-animate keyboard nav, repeated toggles, palette opening.
- Stagger <=40ms/item, <400ms total. Gestures use springs + edge rubber-banding.
- Camera: critically damped spring follow, no jitter, small FOV kick on fast travel, screen-shake toggle.
- Scroll: Lenis + GSAP ScrollTrigger, no scroll-jacking breaking keyboard/AT.
- Reduced motion: fades instead of movement, stop ambient motion. Calm mode goes further.
- Flash safety: <=3 flashes/sec, no large high-contrast strobing.
- Must pass `review-animations` + frame-by-frame slow-motion check.

---

## §9. Technical Architecture & Budgets

- **Stack:** TypeScript, Next.js (App Router, static export or ISR), `three` + `@react-three/fiber` + `@react-three/drei` + custom GLSL/TSL (`WebGLRenderer` primary unless WebGPU feature-detected reliably; single scene code path), GSAP + ScrollTrigger, Lenis, Zustand, CSS variables, Web Audio, Vitest + Playwright. Deploy Vercel or Cloudflare Pages.
- **Architecture:** One persistent canvas behind real DOM; pause rendering when tab hidden or off-screen; render-target portal transitions; proximity-loaded/disposed world chunks; Adaptive Quality Manager (boot benchmark + rolling frame-time monitor with hysteresis; drop resolution scale -> effects -> counts; user override wins; no allocations in render loop; object pooling; strict `dispose()`; WebGL context-loss recovery; DPR caps).
- **Budgets (§9.5):**
  - Critical HTML + JS before canvas: `< 200 kB` gzipped
  - Interactive title: `< 3 s` (mid laptop, fast 4G)
  - Lazy assets: `~25 MB` desktop, `~10 MB` mobile first session
  - Frame rate: `60 fps` mid-range integrated GPU at High; `120` where display allows; `30–60` mid-range phones
  - LCP (DOM): `<= 2.5 s` | CLS: `~0` | INP: `< 200 ms`

---

## §10. Accessibility, SEO & Privacy

- **WCAG 2.2 AA minimum:** Full keyboard nav, visible focus, skip links, semantic landmarks, gamepad parity, `aria-hidden` canvases with mandatory parallel DOM list in overworld, polite ARIA live region for achievements, >=4.5:1 contrast, >=44px touch targets, Readable mode, photosensitivity note + one-click Calm mode.
- **SEO:** SSR HTML for every route, unique titles/descriptions, canonical URLs, `sitemap.xml`, `robots.txt`, build-time OG/Twitter images, JSON-LD (`Person` + `CreativeWork`/`VideoGame` using §3 facts only), meaningful alt text, `<noscript>` pointing to Recruiter mode.
- **Privacy:** Cookie-less analytics (Plausible/Umami) only; telemetry & Playtest Report stay strictly local in browser; `localStorage` only for settings & achievements.

---

## §11. Voice & Copy

- First person, dry, specific, a little mischievous. Short sentences. Designer verbs (`tune`, `cut`, `rebalance`, `playtest`, `instrument`).
- **Banned words:** `passionate`, `seamless`, `elevate`, `unleash`, `cutting-edge`, `synergy`.
- Draft lines (pending Karthic approval):
  - Title: `PRESS START` / `Game designer. Systems, levels, economies. 10+ 3D games shipped.`
  - Boot: `Calibrating the grid…` · `Placing the player capsule.` · `Tip: this loader is also a level.`
  - Overworld hint: `Walk. Everything gray is unfinished. Everything you touch gets a texture pass.`
  - Case study headings: `The problem` · `What I owned` · `What testers did` · `What I changed` · `What I'd change now.`
  - 404: `Level not found. Checkpoint restored.`
  - Contact: `Continue? 9… 8… The timer is decorative. Write to me anyway.`
  - Footer: `Designed and tuned by Karthic. Playtested by you.`

---

## §12 & §15. Phases & Scope Tiers

- **Phases:** 0 Context -> 1 Content Model -> 2 Figma Design (Owner Checkpoint 1) -> 3 Foundation & Recruiter Mode -> 4 Spectacle & 8 Toys -> 5 Motion Pass -> 6 Critique/Audit/Harden/Polish Loop -> 7 Ship & Handover (Owner Checkpoint 2).
- **P0 (must ship):** Recruiter mode, content-complete case studies, About/résumé, working contact, Adaptive Quality Manager, accessibility basics, SEO.
- **P1 (the wow):** Boot & title, overworld with texturing reveal, portal transitions, all 8 toys, Design X-ray, pause menu & settings, 3 Lab instruments (rubber-band, economy, difficulty), achievements, Playtest Report.
- **P2 (the delight):** Player Profile, Art viewer, spline track & formation instruments, sound design, rumble, easter eggs, share image.
