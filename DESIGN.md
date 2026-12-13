# Design System — THE PLAYTEST

> **Authority:** Single source of truth for visual identity, color tokens, typography, 8-pt layout grammar, 3D materials, Emil Kowalski motion tokens, and Adaptive Quality Tiers for Karthic Chandran's portfolio.
> **Bounded by:** `docs/BRIEF_REFERENCE.md` (§2, §4, §7, §8, §9.3, §10) and `docs/DECISIONS.md` (Interpretation A: *Editor Viewport — Spatial Paint Reveal*).
> **Sync contract:** Figma variables (`Theme`, `World Palettes`, `Spacing & Radius`) and runtime CSS custom properties (`src/styles/tokens.css`) MUST match this document 1:1.

---

## 1. Visual Premise: Editor Viewport — Spatial Paint Reveal

The site opens inside a clean, tactile **gray-box blockout level** rendered in matte clay-concrete over a 1.0 m world grid mirrored by an 8-pt DOM drafting grid. Chrome is functional, never ornamental: corner brackets, ruler ticks, and a live world-coordinate crosshair.

- **Neutral base, earned color:** The world begins strictly neutral (`Ink`, `Slate`, `Concrete`, `Chalk`) with one technical accent (`Debug Lime`) reserved for measurements, focus, and HUD telemetry.
- **Spatial paint reveal:** Moving the cursor, player capsule, or camera near a project world—or interacting with its tile—drives a persistent GPU paint-mask that floods that zone with its **distinct 4-color texture pass**.
- **Hard bans (§2):**
  - Zero decorative gradients (no linear/radial background gradients, no purple-to-blue washes, no violet/lavender accents).
  - Zero glassmorphism card stacks (`backdrop-filter` blur stacks are banned; use crisp matte surfaces and 1px structural borders).
  - Zero neon-cyberpunk clichés (no glowing cyan/magenta wireframes, no scanline noise over text).
  - Zero emoji as UI icons (use custom 24x24 SVG icons).
  - Zero visual inheritance from the old Framer site.

---

## 2. Color Tokens & Verified Contrast

Every foreground/background pair below is mathematically verified against **WCAG 2.2 AA** (`>= 4.5:1` for normal text/accents, `>= 3.0:1` for large text and interactive UI borders).

### 2.1 Core Theme Modes (`Theme` Variable Collection)

| Semantic Token (CSS) | Figma Variable | Dark Experience (Default) | Light Recruiter (`?mode=fast` / `prefers-color-scheme: light`) | Role & Usage Rules |
|---|---|---|---|---|
| `--color-bg-ground` | `bg/ground` | `#0C0D10` (Ink) | `#F4F3EE` (Drafting Paper) | Primary viewport & page ground |
| `--color-bg-surface` | `bg/surface` | `#1A1C22` (Slate) | `#FFFFFF` (Clean Sheet) | Panels, cards, case-study modules, Pause Menu |
| `--color-bg-elevated` | `bg/elevated` | `#23262F` (Raised Slate) | `#ECEAE3` (Drafting Tray) | Inset wells, code/number tables, active tabs |
| `--color-border-hairline` | `border/hairline` | `#2A2D36` (Grid Hairline) | `#D2D4D9` (Concrete Hairline) | Non-interactive 8-pt gridlines, dividers, rulers |
| `--color-border-interactive` | `border/interactive` | `#8A8F98` (Concrete) | `#767B84` (Graphite Rule) | Input borders, inactive control outlines (`>= 3.0:1`) |
| `--color-text-primary` | `text/primary` | `#E9E7E1` (Chalk) | `#0C0D10` (Deep Ink) | Headings, body copy, primary controls |
| `--color-text-muted` | `text/muted` | `#8A8F98` (Concrete) | `#4E535E` (Drafting Slate) | Secondary metadata, timestamps, axis ticks |
| `--color-accent` | `accent/primary` | `#C6F432` (Debug Lime) | `#2E5200` (Dark Olive-Lime) | Focus rings, active HUD telemetry, measurement rules, primary CTA |
| `--color-accent-ink` | `accent/on-primary` | `#0C0D10` (Ink) | `#F4F3EE` (Drafting Paper) | Text/icons rendered on solid `--color-accent` fills |
| `--color-accent-tint` | `accent/tint` | `#202712` (Olive Wash 12%*) | `#E5F0C2` (Drafting Lime Wash) | Active selection fill, measurement highlight zone |
| `--color-rare` | `rare/missing-tex` | `#FF2BD6` (Missing-Texture Magenta) | `#A80088` (Print Magenta) | **RARE ONLY:** errors, achievements, missing-texture easter eggs |

*\*In CSS dark mode `--color-accent-tint` may also be expressed as `rgba(198, 244, 50, 0.12)` over `#0C0D10` (composite `#202712`).*

#### Verified WCAG 2.2 Contrast Audit (Core Modes)

| Pair | Dark Ratio | Light Ratio | Compliance |
|---|---|---|---|
| `text/primary` on `bg/ground` | `15.71:1` (`#E9E7E1` / `#0C0D10`) | `17.49:1` (`#0C0D10` / `#F4F3EE`) | AAA |
| `text/primary` on `bg/surface` | `13.77:1` (`#E9E7E1` / `#1A1C22`) | `19.43:1` (`#0C0D10` / `#FFFFFF`) | AAA |
| `text/muted` on `bg/ground` | `5.98:1` (`#8A8F98` / `#0C0D10`) | `6.94:1` (`#4E535E` / `#F4F3EE`) | AA+ |
| `text/muted` on `bg/surface` | `5.24:1` (`#8A8F98` / `#1A1C22`) | `7.71:1` (`#4E535E` / `#FFFFFF`) | AA+ |
| `accent/primary` on `bg/ground` | `15.16:1` (`#C6F432` / `#0C0D10`) | `8.14:1` (`#2E5200` / `#F4F3EE`) | AAA |
| `accent/primary` on `bg/surface` | `13.29:1` (`#C6F432` / `#1A1C22`) | `9.04:1` (`#2E5200` / `#FFFFFF`) | AAA |
| `accent/on-primary` on `accent/primary` | `15.16:1` (`#0C0D10` / `#C6F432`) | `8.14:1` (`#F4F3EE` / `#2E5200`) | AAA |
| `accent/primary` on `accent/tint` | `11.82:1` (`#C6F432` / `#202712`) | `7.57:1` (`#2E5200` / `#E5F0C2`) | AAA |
| `rare/missing-tex` on `bg/ground` | `6.08:1` (`#FF2BD6` / `#0C0D10`) | `6.26:1` (`#A80088` / `#F4F3EE`) | AA+ |
| `border/interactive` on `bg/ground` | `5.98:1` (`#8A8F98` / `#0C0D10`) | `3.83:1` (`#767B84` / `#F4F3EE`) | AA UI (>=3:1) |

> **Magenta guardrail:** `--color-rare` (`#FF2BD6` / `#A80088`) must occupy **< 1% of viewport area** at any time. Never use it for standard CTAs, body highlights, navigation active states, or decorative borders.

---

### 2.2 Eight Project World Palettes (`World Palettes` Variable Collection)

Each project begins in neutral gray-box (`#1A1C22` clay + `#8A8F98` wireframe) and reveals its own **4-color palette** when touched or opened. Zero violet/purple gradients; zero neon-cyberpunk clichés. Every `primary`, `secondary`, and `ink` token is verified `>= 5.0:1` on its world `surface`, and `#0C0D10` ink on `primary` is verified `>= 5.6:1`.

| # | Project (`slug`) | World Concept | `surface` (Base) | `primary` (Hero Gameplay) | `secondary` (Counterpoint) | `ink` (World Label) | Verified Contrast (`pri` / `sec` / `ink` on `surface`) |
|---|---|---|---|---|---|---|---|
| 01 | `thunder-warrior` | Storm basalt, arc discharge, static shield | `#171C22` | `#F5A623` (Arc Amber) | `#38A3A5` (Static Verdigris) | `#F7F3E8` (Charged Chalk) | `8.45` / `5.67` / `15.45` |
| 02 | `soccer-super-striker` | Pitch turf, touchline grass, challenge star | `#132A1E` | `#35B558` (Touchline Grass) | `#F2B705` (Star Gold) | `#F5F7F2` (Chalk Line) | `5.74` / `8.38` / `14.13` |
| 03 | `teli-x-pot` | Kiln clay, P1/P2 portal glaze mouths | `#1F1917` | `#E85D3F` (P1 Vermilion) | `#24B5B0` (P2 Glaze Teal) | `#F7EFE6` (Bisque Cream) | `5.02` / `6.87` / `15.25` |
| 04 | `root-in-love` | Loam soil, growing root, water table | `#1D1712` | `#6CCB5F` (Sprout Root) | `#4BB3E3` (Water Blue) | `#F4EFE6` (Seed Ivory) | `8.74` / `7.48` / `15.49` |
| 05 | `bone-voyage` | Cinder charcoal, comic furnace, bleached bone | `#1C1214` | `#F05945` (Furnace Red) | `#F2C14E` (Brimstone Ochre) | `#F2ECE1` (Bleached Bone) | `5.43` / `10.92` / `15.59` |
| 06 | `press-start-to-play` | Arcade cabinet slate, insert-coin gold, twist red | `#141918` | `#F4D03F` (Coin Gold) | `#F06459` (Subversion Red) | `#EDF0E6` (Manual Paper) | `11.79` / `5.64` / `15.40` |
| 07 | `top-of-tetris` | Cavern slate, I-piece cyan, L-piece ochre | `#151B24` | `#2EC4B6` (Tetromino Cyan) | `#F39237` (Block Ochre) | `#EAEFF5` (Cavern Chalk) | `7.98` / `7.39` / `14.96` |
| 08 | `moon-is-cheese` | Lunar charcoal-navy, aged cheddar, rind amber | `#141A24` | `#F4C44E` (Cheddar Moon) | `#E38B3B` (Rind Amber) | `#FAF3DF` (Moonlight Cream) | `10.68` / `6.67` / `15.75` |

*Light Recruiter Mode mapping for world badges:* Use the world's `surface` as a compact `4px` left accent bar or solid badge chip paired with `ink` text so world color identity survives in Light Mode without ever violating 4.5:1 contrast on `#F4F3EE` drafting paper.

---

## 3. Typography System

All fonts are **self-hosted WOFF2** under `public/fonts/` with `font-display: swap` and zero external Google Fonts CDN calls. **Banned hero faces:** Inter, Roboto, Space Grotesk.

### 3.1 Font Roles

| Role | CSS Token | Family | Weights / Format | Usage Rules |
|---|---|---|---|---|
| **Display** | `--font-display` | `Bricolage Grotesque` | Variable `400–800` (WOFF2, optical sizing) | Page titles, hero headline, section H2s, project names. Tight tracking (`-0.025em`), confident editorial warmth with subtle geometric quirk. |
| **Technical Monospace** | `--font-mono` | `Fragment Mono` | `400` Regular (WOFF2) | HUD coordinates `(X, Y, Z)`, timers, telemetry counters, ruler ticks, keyboard/gamepad keycaps, Design X-ray labels, balancing table numbers. Always `font-variant-numeric: tabular-nums`. |
| **Reading Body** | `--font-body` | `IBM Plex Sans` | `400`, `500`, `600` (WOFF2) | Case-study prose, résumé entries, Systems Lab explanations, forms, Pause Menu labels. Max measure `65ch` for long reading. |
| **Pixel Accent (Rare)** | `--font-pixel` | `Silkscreen` | `400` Regular (WOFF2) | **Strictly restrained:** `PRESS START` title badge, `Continue?` countdown digit, hidden retro achievement tag. Never used for paragraphs, navigation, or body UI. |
| **Readable Fallback** | `[data-readable="true"]` | `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` | Native OS weights | User-toggleable in Pause Menu -> Access tab. Replaces Display and Body with neutral system UI, bumps body line-height to `1.7` and tracking to `+0.01em`. |
| **WebGL 3D Text** | MSDF Atlas | `Bricolage Grotesque` + `Fragment Mono` | MSDF via `troika-three-text` / `drei <Text>` | World-space level titles, 1 m measurement callouts, and `Design note` markers—sharp at any camera angle or DPR. |

### 3.2 Type Scale (8-pt Aligned Vertical Rhythm)

| Token | Desktop (1440px) | Mobile (390px) | Line Height | Tracking | Font Role |
|---|---|---|---|---|---|
| `--text-display-xl` | `64px` (`4rem`) | `40px` (`2.5rem`) | `1.04` | `-0.03em` | `--font-display` (700) |
| `--text-display-lg` | `48px` (`3rem`) | `32px` (`2rem`) | `1.08` | `-0.025em` | `--font-display` (700) |
| `--text-heading-md` | `32px` (`2rem`) | `24px` (`1.5rem`) | `1.16` | `-0.02em` | `--font-display` (600) |
| `--text-heading-sm` | `22px` (`1.375rem`) | `20px` (`1.25rem`) | `1.25` | `-0.01em` | `--font-display` (600) |
| `--text-body-lg` | `18px` (`1.125rem`) | `17px` (`1.0625rem`) | `1.60` | `0em` | `--font-body` (400) |
| `--text-body-md` | `16px` (`1rem`) | `16px` (`1rem`) | `1.60` | `0em` | `--font-body` (400) |
| `--text-ui-sm` | `14px` (`0.875rem`) | `14px` (`0.875rem`) | `1.40` | `0em` | `--font-body` (500) |
| `--text-mono-md` | `14px` (`0.875rem`) | `13px` (`0.8125rem`) | `1.40` | `+0.02em` | `--font-mono` (400, tabular) |
| `--text-mono-xs` | `12px` (`0.75rem`) | `12px` (`0.75rem`) | `1.33` | `+0.04em` | `--font-mono` (400, tabular, uppercase HUD) |

---

## 4. Spatial Grid, Layout Chrome & 3D Material Grammar

### 4.1 8-pt Grid & Spacing Tokens (`Spacing & Radius` Collection)

DOM spacing directly mirrors the 3D world's `1.0 m` major / `0.5 m` minor measurement grid:

| Token | Value | Use |
|---|---|---|
| `--space-1` | `4px` | Micro badge gap, keycap padding, ruler tick step |
| `--space-2` | `8px` | Base grid unit, inline icon gap, touch-target separation minimum |
| `--space-4` | `16px` | Control internal padding, compact card gutter, mobile page margin |
| `--space-6` | `24px` | Card internal padding, section sub-block gap |
| `--space-8` | `32px` | Grid column gutter (desktop), component group separation |
| `--space-12` | `48px` | Module vertical rhythm inside case studies |
| `--space-16` | `64px` | Desktop container outer margin, major band spacing |
| `--space-24` | `96px` | Section separation in Reading / Recruiter views |

- **Container:** Max width `1280px` (`12-column` desktop grid with `24px` gutters; `4-column` mobile grid at `390px` with `16px` outer margins). Equal left and right edges enforced across every viewport (`1440`, `1024`, `768`, `390`, `320`).
- **Touch targets:** Every interactive control outside inline prose has a minimum hit area of `44x44px` with at least `8px` separation from adjacent targets.
- **Border Radius Scale:**
  - `--radius-none`: `0px` — 3D viewport frames, in-scene monitors, Design X-ray canvases
  - `--radius-xs`: `2px` — HUD chips, keyboard/gamepad keycaps, ruler badges, `Illustrative` / `Play` / `Watch` / `Read` tags
  - `--radius-sm`: `4px` — Primary buttons, inputs, case-study cards, Pause Menu modal, Achievement toast
  - `--radius-full`: `9999px` — Live status indicators and slider thumbs only

### 4.2 Functional Drafting Chrome

- **Corner Brackets:** `8px x 8px`, `1px` stroke (`--color-border-interactive` resting, `--color-accent` focused/active) framing interactive viewports, toy sandboxes, and in-scene media monitors.
- **Crosshair & World Telemetry:** Persistent top/bottom thin HUD bar (`40px` desktop, `44px` mobile) displaying live pointer/capsule world coordinates `(X, Y, Z)` in `--font-mono`, current zone/route, active Quality Tier badge, Pause (`Esc`) button, and Recruiter Mode toggle.
- **Ruler Ticks:** Subtle `4px` / `8px` edge ticks on `16px` intervals along major viewport rails and Systems Lab charts—functional scale markers, never wallpaper.
- **In-Scene Media Monitors:** Real project screenshots, GIFs, and videos appear inside framed technical monitors (in 3D or crisp 0px-radius bordered monitor frames in DOM) with subtle header metadata (`SOURCE // 01`), never generic rounded thumbnail cards.
- **Iconography & Adaptive Input Glyphs:** Custom `24x24px` SVGs (`1.5px` stroke, miter/square caps matching drafting aesthetic). Input hints adapt automatically to detected input device (`Keyboard/Mouse`, `Touch`, `Gamepad`) using **generic geometric button glyphs** (keycap box, mouse outline, generic 4-button diamond with highlighted cardinal dot)—**never trademarked Xbox, PlayStation, or Nintendo icons**.

### 4.3 3D Blockout -> Texture Material Spec

- **Gray-Box State (Default Unvisited):**
  - Matte clay-concrete PBR (`baseColor: #2A2D36` / `#3A3F4B` tonal steps, `roughness: 0.90`, `metalness: 0.0`), triplanar world-space `1.0 m` major / `0.5 m` minor grid lines in `#8A8F98` (subtle 18% opacity) + fine procedural plaster/clay micro-noise so surfaces feel physical rather than flat untextured primitives.
  - Screen-space or inverted-hull edge outline pass (`1px` Ink `#0C0D10` silhouette, soft Concrete crease; shifts to Debug Lime `#C6F432` when hovered or targeted).
- **Textured State (Revealed via Spatial Paint Mask):**
  - World-space GPU paint-mask (`R8` splat texture + smooth radial proximity SDF around player capsule/cursor, with noise-perturbed ink edge `0.15 m` wide tinted briefly in `--color-accent` as the wave passes).
  - Inside the painted mask, geometry cross-blends from clay-concrete into the project's 4-color stylized PBR palette (`surface`, `primary`, `secondary`, `ink`) with subtle world-specific material response (e.g., matte basalt + emissive amber arc for *Thunder Warrior*, turf grain for *Soccer Super Striker*, kiln ceramic glaze for *Teli x Pot*).
  - Painted coverage persists for the session and feeds local Playtest Report telemetry (`% level textured`).

---

## 5. Motion Language (Emil Kowalski Baseline — §8)

Motion is engineered, never decorative. Browser default easings (`ease`, `ease-in`, `ease-in-out`) are **banned** for bespoke UI motion; every transition uses a named token below.

### 5.1 Four Motion Tiers

| Tier | Purpose | Frequency | Budget & Rules |
|---|---|---|---|
| **1. Ambient** | Subtle spatial life (floating grid dust, gentle water/root idle sway, telemetry tick) | Continuous while visible | Zero distraction; stops completely under `prefers-reduced-motion`, Calm Mode, and when tab is hidden (`visibilitychange`). |
| **2. Responsive** | Direct feedback to user input (button `:active`, toggle switches, hover highlights, slider scrubbing, Design X-ray tab clip) | High | `120–220ms` (`0ms` for repeated keyboard shortcuts). Strictly interruptible (`transition` or velocity-preserving spring, never `@keyframes`). |
| **3. Narrative** | Guided spatial continuity (Pause Menu drawer, Fast Travel palette, panel reveals, toy Design Note popover, overworld spline travel) | Occasional | Panels `<= 300ms`; exits faster than entrances. Origin-aware popovers (`var(--trigger-origin)`). |
| **4. Spectacle** | High-craft signature moments (Boot capsule drop, Portal render-target warp into project world, Boss phase / Paint-reveal wave) | **Hard cap: `<= 3` per visit** | `600–1200ms`, **always skippable** on any key/click/Esc. Nothing blocks input `> 400ms` unless skippable cinematic. |

### 5.2 Custom Easing, Spring & Duration Tokens

| Token | Definition | Used For |
|---|---|---|
| `--ease-out-strong` | `cubic-bezier(0.23, 1, 0.32, 1)` | UI entrances, button press recovery, popover opens, paint-edge settle |
| `--ease-in-out-smooth` | `cubic-bezier(0.77, 0, 0.175, 1)` | On-screen morphs, Design X-ray `clip-path` wipes, camera spline eases |
| `--ease-drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | Pause Menu drawer, mobile sheets, Fast Travel overlay |
| `--spring-snappy` | `stiffness: 420, damping: 32, mass: 1` *(Apple equiv: `duration: 0.32s, bounce: 0.08`)* | Interactive toy snaps, crosshair lock, formation switches, selection pills |
| `--spring-soft` | `stiffness: 180, damping: 26, mass: 1` *(Apple equiv: `duration: 0.55s, bounce: 0.12`)* | Critically damped camera follow, rubber-band drag release, card settle |
| `--dur-press` | `140ms` (`120–160ms`) | Button `:active` `scale(0.97)` press & release |
| `--dur-ui` | `180ms` (`120–220ms`) | Hover states, tooltips (`0ms` on subsequent hover), small popovers |
| `--dur-panel-enter` | `260ms` (`<= 300ms`) | Modals, Pause Menu, Fast Travel, Achievement toast enter |
| `--dur-panel-exit` | `180ms` (`< enter`) | Modals, drawers, toast exit (exits always snappier than entrances) |
| `--dur-portal` | `850ms` (`600–1200ms`) | Skippable world/case-study render-target portal transition |

### 5.3 Non-Negotiable Motion Engineering Rules

1. **No `scale(0)` entrances:** Every scaling entrance begins at `scale(0.94)` (permitted window `0.92–0.96`) with `opacity: 0`.
2. **Origin awareness:** Popovers, tooltips, and `Design note` hotspots scale from `transform-origin: var(--trigger-origin)`. Centered modals (Pause Menu, Playtest Report) scale from `center`.
3. **Tactile press:** Every button and pressable tile applies `transform: scale(0.97)` on `:active` (`140ms var(--ease-out-strong)`).
4. **High-frequency keyboard rule:** Keyboard-initiated actions (arrow/Tab focus movement, `/` Fast Travel open, `Esc` Pause rapid toggle, Design X-ray number keys `1–4`) execute with **zero sluggish motion** (`0ms` or instant state snap / `<= 80ms` opacity).
5. **GPU-composited properties only:** Animate exclusively `transform`, `opacity`, `clip-path`, and shader uniforms. **Never** animate layout (`width`, `height`, `padding`, `margin`, `top`, `left`). Use `filter` sparingly (max `blur(2px)` only when masking a crossfade; never heavy blur).
6. **Interruptibility:** Use CSS transitions or velocity-preserving springs for any stateful UI—never `@keyframes` for toggles or dynamic toast stacks. No input/animation locks.
7. **Touch hover guard:** Gate all pointer hover transforms inside `@media (hover: hover) and (pointer: fine)` so touch taps never stick in hover state.
8. **Stagger bounds:** `<= 40ms` per item, `< 400ms` total sequence, non-uniform decay (e.g., `0ms, 35ms, 65ms, 90ms`), never blocking pointer/keyboard interaction.
9. **Camera & scroll discipline:** Critically damped spring follow with zero jitter; subtle `+4°` max FOV kick on fast travel; optional screen-shake toggle (default subtle, off in Reduced Motion & Calm). Lenis + GSAP ScrollTrigger drives Overworld spline progress without breaking native keyboard scrolling, screen readers, or document routes.
10. **Reduced Motion, Calm Mode & Flash Safety:**
    - `prefers-reduced-motion: reduce`: replace spatial movement/transforms with `160ms` opacity fades, halt all ambient 3D drift, disable FOV kick and screen shake, replace portal warps with quick crossfades.
    - **Calm Mode** (upfront on Boot & Pause Menu): enforces Reduced Motion + disables particle bursts, switches spatial paint reveal to clean static toggle, softens audio transients, disables gamepad rumble.
    - **Flash limit:** Hard cap `<= 3 flashes/second`; zero large high-contrast strobing (WCAG 2.2 SC 2.3.1).
11. **Phase 5 Verification Gate:** Every interactive motion must pass `review-animations` and a Chrome DevTools 2x–5x slow-motion frame-by-frame inspection.

---

## 6. GPU Showcase & Adaptive Quality Tiers (§9.3)

One persistent WebGL canvas runs behind semantic DOM routes (`Off` tier unmounts/never initializes WebGL). The **Adaptive Quality Manager** runs a real 60-frame GPU benchmark during Boot calibration to pick an initial tier, then monitors rolling frame times with hysteresis (downgrading only after sustained misses and upgrading conservatively). **User manual selection in Boot or Pause Menu always overrides auto-selection.**

| Tier | DPR Cap | Render Scale | Shadows | Post-Processing & Outline | Paint-Mask Res | Instances & Particles | Physics / Toys | In-Scene Media | Target Hardware & FPS |
|---|---|---|---|---|---|---|---|---|---|
| **Off** (`Recruiter` / Fallback / No WebGL) | N/A (DOM only) | N/A | None | None | CSS palette swap only | None | Lightweight 2D Canvas/SVG or recorded video fallback | Crisp HTML `<video>` / `<img>` monitors | Any device / instant load (`< 200 kB` critical) |
| **Low** | `1.0` | `0.70x` | Off (baked contact blob) | Crisp flat edge shader (no multi-pass post) | `256x256` | `25%` instances, zero ambient particles | Simplified kinematics, fixed 30Hz step | Static posters + click-to-play video | Entry mobile / older integrated GPU (`30–60 fps`) |
| **Medium** | `1.5` | `0.85x` | Single directional PCF (`1024px`) | Depth-normal edge outline only | `512x512` | `50%` instances, minimal particles | Full toy rules, 60Hz fixed step | Compressed MP4/WebM monitors on active zone | Mid-range phones / thin ultrabooks (`45–60 fps`) |
| **High** *(Default mid-laptop target)* | `2.0` | `1.00x` | Soft PCF (`2048px`) | Full edge outline + subtle bloom on `accent` only | `1024x1024` | `100%` instances, tactile sparks/dust | Full toy physics + GPU-instanced squads/roots | Live video textures on nearby monitors | Mid-range integrated / Apple Silicon (`60 fps`, `120 fps` on ProMotion where headroom allows) |
| **Ultra** | `2.0` | `1.00x` (supersampled AA) | Cascaded / high-res PCF (`4096px`) | Full outline + GTAO/SSAO + high-precision paint edge + portal RTT at 1.0x | `2048x2048` | `150%` environmental detail & trail history | Full 60/120Hz physics + SDF detail | Full-rate video textures + subtle screen phosphor sheen | Discrete GPU / M-series Pro/Max (`60–120 fps`) |

### Adaptive Degradation & Lifecycle Rules
- **Downgrade order (least disruptive first):** (1) Render resolution scale (`1.0 -> 0.85 -> 0.70`) -> (2) Post-processing passes (AO -> bloom -> outline) -> (3) Particle & non-gameplay instance counts. Never break toy mechanics or legibility.
- **Idle & visibility pause:** Pause `requestAnimationFrame` loop immediately when `document.hidden === true` or when canvas is fully occluded by a full-page DOM route.
- **Memory discipline:** Zero object allocations inside `useFrame`; pre-allocated `THREE.Vector3` / `Matrix4` pools; proximity-loaded world chunks strictly call `.dispose()` on geometries, materials, and render targets when unloaded.
- **Context loss recovery:** Listen to `webglcontextlost` and `webglcontextrestored`; on unrecoverable loss, fall back gracefully to `Off` (Recruiter/DOM) mode with a calm, non-alarmist notice—never a blank black rectangle.

---

## 7. Sound & Haptics Architecture (§7)

- **Opt-in by default:** Muted on initial page load until an explicit user gesture (sound toggle on Boot/Title or Pause Menu).
- **Web Audio Synthesis:** Lightweight procedural UI clicks, hover ruler ticks, paint-reveal wash, and achievement chime (zero heavy audio files blocking first load).
- **Per-World Ambience & Spatial Mixing:** Quiet world-specific ambient bed crossfaded by Overworld proximity and dampened when reading case studies.
- **Accessibility:** On-screen captions for any spoken audio; independent Master / UI / Ambience volume sliders in Pause Menu -> Sound tab.
- **Gamepad Rumble:** Subtle haptic pulses on toy interactions via Gamepad `vibrationActuator`, automatically disabled in Calm Mode and toggleable in Pause Menu -> Controls tab.
