# Architecture & Design Decisions

> **Precedence Rule (§0.1):** `docs/BRIEF_REFERENCE.md` beats skill defaults, which beat agent taste. Every conflict between an installed skill and a hard brief requirement is logged below with its binding resolution.

---

## 1. Installed Skill & Tool Inventory (Phase 0 Audit)

Verified against the local Antigravity environment (`/Users/sidchan/.gemini/config/`):

| Capability Area | Installed Skill / Tool | Version / Path | Role in This Build |
|---|---|---|---|
| **Design System & Audit** | `impeccable` | `v4.11.1` (`/Users/sidchan/.gemini/config/skills/impeccable`) | Product schema (`PRODUCT.md`), visual critique rubric (`critique`), technical/a11y audit (`audit`), hardening (`harden`), polish (`polish`), optimization (`optimize`). |
| **Anti-Slop & Layout Rigor** | `design-taste-frontend` (`tasteskill`) | `v2.5.1` (`/Users/sidchan/.gemini/config/skills/taste-skill`) | Anti-slop enforcement (no purple/violet gradients, no fake reviews, equal content edges, `>=44px` tap targets, crisp copy discipline). Overridden where static-template defaults clash with the brief (see ADR-001, ADR-002, ADR-005). |
| **Design-to-Code & Figma** | `figma` plugin + 18 Figma skills + Figma MCP | `/Users/sidchan/.gemini/config/plugins/figma/skills/*` (`figma-create-new-file`, `figma-use`, `figma-generate-library`, `figma-generate-design`, `figma-use-motion`, `figma-design-to-code`, `figma-spec`, etc.) | Phase 2 variable collections, component library, 1440/390 key screens, motion specs, visual screenshot critique, and handoff (`docs/FIGMA_HANDOFF.md`). |
| **3D / WebGL / Shaders** | `threejs-webgl`, `react-three-fiber` | `/Users/sidchan/.gemini/config/skills/threejs-webgl`, `.../react-three-fiber` | Persistent R3F canvas, custom GLSL/TSL paint-reveal & outline shaders, instanced toys, MSDF 3D text, strict `.dispose()` lifecycle & context-loss recovery. |
| **Motion Craft & Review** | Full Emil Kowalski suite (`emil-design-eng`, `review-animations`, `animate`, `choreograph`, `gestures`, `animation-performance`, `improve-animations`, `find-animation-opportunities`, `remove-animations`, `apple-design`, `mobile-native`) | `/Users/sidchan/.gemini/config/skills/` | §8 custom easing/spring tokens, interruptibility, `scale(0.94)` entrances, zero sluggish keyboard motion, Phase 5 `review-animations` audit and 2x–5x slow-motion inspection. |

---

## 2. Brief-vs-Skill Conflict Overrides (ADR Log)

### ADR-001 — Real Contact Data vs. `taste-skill` `.example` Stand-in Rule
- **Conflict:** `taste-skill` House Rule 9 mandates contacts on `.example` domains and forbids real phone formats. Brief §3.1 and §3.4 explicitly require removing the old site's broken `example@example.com` and `123456789` placeholders and publishing Karthic's verified email (`karthicchandran33@gmail.com`) and real profiles (`karthicc.itch.io`, `linkedin.com/in/karthic-chandran`).
- **Decision:** **Brief wins.** Ship real email and real external profile URLs on `/contact`, `/about`, and Recruiter Mode. Per §6.10, keep Karthic's phone number (`+91 94005 49107`) inside the locally hosted résumé PDF only (not scraped publicly on HTML pages) pending owner confirmation in `docs/CONTENT_GAPS.md`.

### ADR-002 — Deterministic Stack & Palette vs. `taste-skill` `starter.html` & Randomized Dealing
- **Conflict:** `taste-skill` §4 prescribes starting from `assets/starter.html` and running `start.mjs deal` / `deal.mjs` to randomly deal palettes, font pairings, heroes, and layout sections. Brief §7 and §9 mandate a Next.js App Router + React Three Fiber + Three.js + GSAP/Lenis application with a fixed Blockout -> Texture Pass visual identity (`#0C0D10`, `#1A1C22`, `#8A8F98`, `#E9E7E1`, `#C6F432`, `#FF2BD6`) and specific typography (`Bricolage Grotesque`, `Fragment Mono`, `IBM Plex Sans`).
- **Decision:** **Brief wins.** Do not copy `starter.html` or run randomized palette/layout dealing. Retain `taste-skill`'s durable engineering and anti-slop guardrails (equal left/right edges, zero violet/purple washes, `>=44px` tap targets, zero invented testimonials, zero unverified copy claims).

### ADR-003 — Ask-Once-Then-Proceed vs. `impeccable` Interactive Interview Gate
- **Conflict:** `impeccable/reference/init.md` and `shape.md` instruct pausing for an interactive Q&A round before authoring `PRODUCT.md` or design specifications. Brief §0.3 mandates collecting all §13 owner questions into a single checkpoint message and continuing immediately with honest `[[NEEDS]]` placeholders without blocking.
- **Decision:** **Brief wins.** Author `PRODUCT.md`, `DESIGN.md`, and Phase 1 content files directly from verified §3 facts, flag every unknown explicitly as `[[NEEDS]]`, and consolidate all owner questions in `docs/CONTENT_GAPS.md` for Owner Checkpoint 1.

### ADR-004 — `WebGLRenderer` Primary Path with Feature-Detected WebGPU Single Scene Code Path
- **Conflict:** Some modern Three.js guides default immediately to `WebGPURenderer`, which still exhibits inconsistent support across Safari/iOS WebViews, older integrated GPUs, and headless CI environments. Brief §9 requires `"WebGLRenderer primary unless WebGPU feature-detected reliably; single scene code path"`.
- **Decision:** **Brief wins.** Ship `THREE.WebGLRenderer` (WebGL2) as the primary, battle-tested production renderer. Author custom materials and shaders cleanly (modular GLSL / TSL-compatible shader boundaries) so a future or feature-detected `WebGPURenderer` path executes the exact same scene graph, state store, and toy logic—never maintaining two divergent 3D scene implementations.

### ADR-005 — Game-Design Labels (`Illustrative`, `Design note`) vs. `taste-skill` No-Caption Rule
- **Conflict:** `taste-skill` House Rule 1 bans captions or descriptions under images, renders, or visuals. Brief §2 and §4 require visibly labelling client-work toys (*Thunder Warrior*, *Soccer Super Striker*) as **Illustrative** (IP safety) and placing one optional `Design note` hotspot per toy.
- **Decision:** **Brief wins for functional design/IP chrome.** Keep standard screenshots and in-scene monitor frames clean and free of redundant filler captions, while preserving crisp `Illustrative` metadata badges and opt-in `Design note` hotspots where required by §2 and §4.

### ADR-006 — Overworld Spline Scroll vs. Anti-Scroll-Jacking Rule
- **Conflict:** `taste-skill` §6 prohibits scroll-jacking. Brief §4 and §8 specify Lenis + GSAP ScrollTrigger driving camera progression along the Overworld spline while explicitly forbidding scroll-jacking that breaks keyboard or assistive-technology navigation.
- **Decision:** **Reconciled.** Apply smooth spline scroll **only** to the Experience Mode Overworld canvas on `/`, always accompanied by native keyboard focus traversal, a mandatory parallel semantic DOM destination list, instant Fast Travel (`/` or `Tab`), and zero scroll hijacking on reading/document routes (`/work`, `/work/[slug]`, `/about`, `/lab`, `/contact`, and `?mode=fast`).

### ADR-007 — Typography Architecture & Self-Hosting
- **Decision:** Standardize on 3 core self-hosted WOFF2 roles plus 2 specialized utilities (all OFL 1.1, zero CDN requests):
  1. Display: `Bricolage Grotesque` (variable) — distinct editorial personality with geometric precision; explicitly avoids banned Inter/Roboto/Space Grotesk hero cliché.
  2. Technical Monospace: `Fragment Mono` (tabular numerals) — crisp coordinate HUD, telemetry counters, ruler ticks, balancing tables.
  3. Reading Body: `IBM Plex Sans` — high legibility for 10-module case studies and résumé scanning.
  4. Rare Pixel Accent: `Silkscreen` — strictly limited to `PRESS START`, `Continue?` countdown numerals, and rare retro achievement badges.
  5. `Readable` Mode Fallback: Native `system-ui` stack with expanded line-height (`1.7`) for accessibility.
  6. WebGL 3D Text: MSDF atlases (`troika-three-text` / `drei <Text>`) generated from `Bricolage Grotesque` and `Fragment Mono`.

### ADR-008 — High-Contrast Light Recruiter Accent Substitution
- **Problem:** Debug Lime (`#C6F432`) achieves `15.16:1` contrast on dark Ink (`#0C0D10`) but collapses to `~1.24:1` on warm drafting paper (`#F4F3EE`), failing WCAG 2.2 AA.
- **Decision:** In High-Contrast Light Recruiter Mode (`?mode=fast` / `prefers-color-scheme: light`), map `--color-accent` to **Dark Olive-Lime `#2E5200`** (`8.14:1` on `#F4F3EE`, `9.04:1` on `#FFFFFF` — WCAG AAA), paired with soft drafting wash `#E5F0C2` (`7.57:1` with `#2E5200` text) and print-safe rare magenta `#A80088` (`6.26:1` on `#F4F3EE`). This preserves the exact yellow-green drafting lineage while guaranteeing effortless legibility for recruiters.

---

## 3. §16.6 Creative Direction Comparison: Blockout -> Texture Pass

Brief §16.6 requires exploring **two distinct architectural interpretations** of the `Blockout -> Texture pass` visual premise, comparing them honestly, selecting one, and locking the rationale before Figma or engineering begins.

### Interpretation A (CHOSEN): "Editor Viewport — Spatial Paint Reveal"
- **Mechanic:** The Overworld opens as a tactile matte clay-concrete gray-box level resting on a `1.0 m` / `8-pt` drafting grid with subtle depth/normal edge outlines and a coordinate crosshair HUD. Moving the player capsule or pointer into proximity of any of the 8 project worlds—or touching its toy—writes into a persistent world-space GPU paint-mask (`R8` splat texture + radial SDF falloff). Inside the painted region, clay-concrete smoothly reveals that project's unique 4-color stylized texture pass and micro-details, bordered briefly by a Debug Lime (`#C6F432`) wavefront while ruler ticks and functional HUD remain crisp.
- **Persistence:** Painted regions stay colored for the session, leaving a spatial trail of visited worlds that feeds local Playtest Report telemetry (`% of level textured`).

### Interpretation B (REJECTED): "Render Pass Scrub — Post-Process Shader Slice"
- **Mechanic:** The camera orbits a fully lit scene while a full-screen post-processing split-plane (diagonal wipe, vertical draggable curtain, or global scroll slider) scrubs the entire viewport simultaneously across G-buffer passes (`Wireframe` -> `Clay Blockout` -> `Final Lit`).
- **Persistence:** Global and stateless—scrolling or dragging back immediately reverts the entire screen to wireframe/gray-box.

### Evaluation Matrix

| Criterion | Interpretation A: Spatial Paint Reveal (CHOSEN) | Interpretation B: Render Pass Scrub (REJECTED) |
|---|---|---|
| **§4 Test (*What does this reveal about how Karthic designs?*)** | **Strong pass.** Mirrors real game-design iteration: level starts as measurable gray-box metrics, and *player attention/playtesting* completes the world. Directly ties exploration to systems design. | **Weak pass.** Reads like a technical-artist / graphics-engineer G-buffer breakdown reel rather than a gameplay & systems designer's playtest. |
| **Spatial Memory & Playtest Report** | **Native fit.** Persistent painted footprints visually track which worlds the visitor has touched, directly driving local Playtest Report archetypes (*Mapper*, *Completionist*) and achievements. | **Poor fit.** A global screen wipe leaves no spatial record of which project worlds the visitor actually explored. |
| **Recruiter Mode & Quality Tier Degradation** | **Degrades cleanly to zero WebGL.** On `Ultra`/`High` it runs as a GPU paint-mask shader; on `Low` it uses cheap vertex/zone blend uniforms; in Recruiter Mode (`Off`) each project card transitions cleanly from neutral concrete blockout to its 4-color accent bar via pure CSS variables. | **Fragile degradation.** Depends on expensive dual-pass MRT / multi-render-target compositing that collapses on `Low` mobile GPUs and turns into an awkward image slider in Recruiter Mode. |
| **Zero Gimmickry & Visual Calm** | **Calm and focused.** Only the world you engage earns color; the surrounding blockout stays quiet neutral concrete so typography and HUD stay effortless to scan. | **Visual noise.** A diagonal full-screen seam slices straight through typography, HUD chrome, and case-study layouts, creating gimmickry and visual fatigue. |
| **Separation from Design X-ray (§4 #5)** | **Clean separation.** Overworld owns *Spatial Paint Reveal* (exploration), while Case Studies own the structured 4-layer *Design X-ray* switch (`Final` / `Blockout` / `Systems` / `Numbers`) for analytical inspection. | **Redundant.** Collapses the Overworld mechanic into the exact same pass-switching gimmick as Design X-ray. |

### Locked Decision
**Interpretation A ("Editor Viewport — Spatial Paint Reveal") is locked** as the single visual and shader architecture for Phase 2 (Figma) and Phases 3–4 (Next.js + R3F implementation). Interpretation B's analytical layer-switching concept is reserved solely for the explicit `Final / Blockout / Systems / Numbers` **Design X-ray** toggle inside individual project case studies.
