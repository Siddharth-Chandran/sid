# Figma Design System & Screen Handoff — THE PLAYTEST

> **Phase 2 Deliverable (Owner Checkpoint 1)**
> **Figma File URL:** https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1
> **File Key:** `pKTOE55aCwCaOYO37k0JG1`
> **Token & Spec Authority:** 1:1 locked to [DESIGN.md](../DESIGN.md) and [content/en/](../content/en/) (zero fabrication; zero §2 anti-slop signatures; zero visual inheritance from the old Framer site).

---

## 1. Document Architecture & Starter Plan Constraints

Because the authenticated Figma workspace operates on the **Figma Starter plan**, two structural adaptations were applied cleanly without sacrificing a single token, mode, component, screen, or motion specification:

1. **3-Page Organization (Starter 3-page cap):** Motion Specs lives cleanly sectioned to the right of Component Library on Page 2 (`x = 2240, y = 80`, `+340px` clear gap beyond the Component Library's `maxRightX = 1900`).
2. **Sibling Light Recruiter Variable Collection (Starter 1-mode cap):** `Theme` holds the `Dark Experience` mode, and sibling collection `Theme — Light Recruiter` holds the exact `Light Recruiter` (`?mode=fast`) semantic aliases pointing to `Primitives`, preserving identical variable names, scopes, and WEB `var(--color-*)` code syntax. On a Professional+ plan (or in runtime CSS `src/styles/tokens.css`), both collapse into a single dual-mode `Theme` switch (`:root` vs `[data-theme="light"]`).

### Pages

| Page | Page ID | Deep Link | Contents |
|---|---|---|---|
| **Foundations & Variables** | `0:1` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=0-1 | Variable collections, Text/Effect styles, Foundations & Variables Specimen (`3:110`, `1600×4170`) |
| **Component Library & Motion Specs** | `3:2` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=3-2 | 17 reusable variable-bound components/sets (`x: 120..1900`) + Motion Specs board (`8:564`, `x: 2240, y: 80`, `1600×1526`) |
| **Key Screens — 1440 & 390** | `3:3` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=3-3 | All 11 key screens in 2 clean rows: Row 1 (`01`–`06` at `y = 120`), Row 2 (`07`–`11` at `y = 2747`) |

---

## 2. Variable Collections, Modes & Styles

Every variable uses explicit Figma `scopes` (never `ALL_SCOPES`; raw `Primitives` are hidden with `scopes = []`) and WEB code syntax wrapped in `var(--...)` matching `DESIGN.md` 1:1.

### 2.1 Variable Collections

| Collection | Collection ID | Mode(s) | Var Count | Purpose |
|---|---|---|---|---|
| `Primitives` | `VariableCollectionId:3:4` | `Value` (`3:0`) | 18 | Raw hex primitives (`neutral/*`, `accent/*`, `rare/*`), hidden from pickers (`scopes: []`) |
| `Theme` | `VariableCollectionId:3:23` | `Dark Experience` (`3:1`) | 11 | Semantic aliases for Dark Experience default (`#0C0D10`, `#1A1C22`, `#C6F432`, `#FF2BD6`) |
| `Theme — Light Recruiter` | `VariableCollectionId:3:24` | `Light Recruiter` (`3:2`) | 11 | Semantic aliases for `?mode=fast` High-Contrast Light (`#F4F3EE`, `#FFFFFF`, `#2E5200` 8.14:1 AAA, `#A80088`) |
| `World Palettes` | `VariableCollectionId:3:47` | `Value` (`3:3`) | 32 | 8 project worlds × 4 tokens (`surface`, `primary`, `secondary`, `ink`), zero purple/violet gradients |
| `Spacing & Radius` | `VariableCollectionId:3:80` | `Value` (`3:4`) | 12 | 8-pt grid spacing (`4, 8, 16, 24, 32, 48, 64, 96`) + radii (`0, 2, 4, 9999`) |

### 2.2 Semantic Theme Variable IDs (`Theme` & `Theme — Light Recruiter`)

| Token | CSS Variable | Dark ID (`Theme`) | Dark Hex | Light ID (`Theme — Light Recruiter`) | Light Hex |
|---|---|---|---|---|---|
| `bg/ground` | `var(--color-bg-ground)` | `VariableID:3:25` | `#0C0D10` | `VariableID:3:26` | `#F4F3EE` |
| `bg/surface` | `var(--color-bg-surface)` | `VariableID:3:27` | `#1A1C22` | `VariableID:3:28` | `#FFFFFF` |
| `bg/elevated` | `var(--color-bg-elevated)` | `VariableID:3:29` | `#23262F` | `VariableID:3:30` | `#ECEAE3` |
| `border/hairline` | `var(--color-border-hairline)` | `VariableID:3:31` | `#2A2D36` | `VariableID:3:32` | `#D2D4D9` |
| `border/interactive` | `var(--color-border-interactive)` | `VariableID:3:33` | `#8A8F98` | `VariableID:3:34` | `#767B84` |
| `text/primary` | `var(--color-text-primary)` | `VariableID:3:35` | `#E9E7E1` | `VariableID:3:36` | `#0C0D10` |
| `text/muted` | `var(--color-text-muted)` | `VariableID:3:37` | `#8A8F98` | `VariableID:3:38` | `#4E535E` |
| `accent/primary` | `var(--color-accent)` | `VariableID:3:39` | `#C6F432` | `VariableID:3:40` | `#2E5200` |
| `accent/on-primary` | `var(--color-accent-ink)` | `VariableID:3:41` | `#0C0D10` | `VariableID:3:42` | `#F4F3EE` |
| `accent/tint` | `var(--color-accent-tint)` | `VariableID:3:43` | `#202712` | `VariableID:3:44` | `#E5F0C2` |
| `rare/missing-tex` | `var(--color-rare)` | `VariableID:3:45` | `#FF2BD6` | `VariableID:3:46` | `#A80088` |

### 2.3 World Palettes Variable IDs (`World Palettes`)

| World | `surface` | `primary` | `secondary` | `ink` |
|---|---|---|---|---|
| `01-thunder-warrior` | `VariableID:3:48` (`#171C22`) | `VariableID:3:49` (`#F5A623`) | `VariableID:3:50` (`#38A3A5`) | `VariableID:3:51` (`#F7F3E8`) |
| `02-soccer-super-striker` | `VariableID:3:52` (`#132A1E`) | `VariableID:3:53` (`#35B558`) | `VariableID:3:54` (`#F2B705`) | `VariableID:3:55` (`#F5F7F2`) |
| `03-teli-x-pot` | `VariableID:3:56` (`#1F1917`) | `VariableID:3:57` (`#E85D3F`) | `VariableID:3:58` (`#24B5B0`) | `VariableID:3:59` (`#F7EFE6`) |
| `04-root-in-love` | `VariableID:3:60` (`#1D1712`) | `VariableID:3:61` (`#6CCB5F`) | `VariableID:3:62` (`#4BB3E3`) | `VariableID:3:63` (`#F4EFE6`) |
| `05-bone-voyage` | `VariableID:3:64` (`#1C1214`) | `VariableID:3:65` (`#F05945`) | `VariableID:3:66` (`#F2C14E`) | `VariableID:3:67` (`#F2ECE1`) |
| `06-press-start-to-play` | `VariableID:3:68` (`#141918`) | `VariableID:3:69` (`#F4D03F`) | `VariableID:3:70` (`#F06459`) | `VariableID:3:71` (`#EDF0E6`) |
| `07-top-of-tetris` | `VariableID:3:72` (`#151B24`) | `VariableID:3:73` (`#2EC4B6`) | `VariableID:3:74` (`#F39237`) | `VariableID:3:75` (`#EAEFF5`) |
| `08-moon-is-cheese` | `VariableID:3:76` (`#141A24`) | `VariableID:3:77` (`#F4C44E`) | `VariableID:3:78` (`#E38B3B`) | `VariableID:3:79` (`#FAF3DF`) |

### 2.4 Spacing & Radius Variable IDs (`Spacing & Radius`)

- **Spacing (`scopes: ["GAP"]`):** `space/1` (`3:81`, 4px), `space/2` (`3:82`, 8px), `space/4` (`3:83`, 16px), `space/6` (`3:84`, 24px), `space/8` (`3:85`, 32px), `space/12` (`3:86`, 48px), `space/16` (`3:87`, 64px), `space/24` (`3:88`, 96px).
- **Radius (`scopes: ["CORNER_RADIUS"]`):** `radius/none` (`3:89`, 0px), `radius/xs` (`3:90`, 2px), `radius/sm` (`3:91`, 4px), `radius/full` (`3:92`, 9999px).

### 2.5 Text Styles & Effect Styles

- **Verified Self-Hosted Typography (all confirmed available & rendered natively in Figma — zero Inter/Roboto/Space Grotesk fallback):**
  - `Display/XL` (`Bricolage Grotesque Bold 64/67 -3%`), `Display/LG` (`48/52 -2.5%`), `Display/XL-Mobile` (`40/42 -3%`), `Heading/MD` (`SemiBold 32/37 -2%`), `Heading/SM` (`SemiBold 22/28 -1%`).
  - `Body/LG` (`IBM Plex Sans Regular 18/29`), `Body/MD` (`16/26`), `UI/SM` (`Medium 14/20`), `UI/SM-SemiBold` (`SemiBold 14/20`).
  - `Mono/MD` (`Fragment Mono Regular 14/20 +2%`), `Mono/XS` (`12/16 +4%`, tabular HUD/coords).
  - `Pixel/Badge` (`Silkscreen Regular 14/18 +4%`), `Pixel/Display` (`48/52 +2%`, strictly restrained to `PRESS START` and `Continue?` countdown).
- **Effect Styles:** `Elevation/Panel`, `Elevation/Toast`, `Focus/Debug-Lime` (2px `#C6F432` outer halo), `Focus/Olive-Lime` (2px `#2E5200` outer halo).

---

## 3. Component Library & Motion Specs Inventory (Page 2: `3:2`)

| Asset | Node ID | Deep Link | Variants / Structure |
|---|---|---|---|
| `Icon/Crosshair` | `6:8` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=6-8 | 24×24 SVG drafting reticle (`INSTANCE_SWAP` ready) |
| `Icon/Pause` | `6:12` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=6-12 | 24×24 SVG pause bars |
| `Icon/FastTravel` | `6:15` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=6-15 | 24×24 SVG waypoint diamond |
| `Icon/Trophy` | `6:19` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=6-19 | 24×24 SVG drafting trophy (zero console marks) |
| `Icon/Play`, `Icon/Watch`, `Icon/Read` | `6:22`, `6:25`, `6:29` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=6-22 | Honest link-type icons |
| `InputGlyph` | `6:54` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=6-54 | 4 variants (`Keyboard`, `Mouse`, `Touch`, generic 4-dot `Gamepad` diamond — ZERO trademarked console logos) |
| `Button` | `6:75` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=6-75 | 9 variants (`Primary/Secondary/Ghost × Default/Hover/Focus`), `44px` min-height, `Label` text property |
| `DesignXraySwitch` | `6:130` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=6-130 | 4 variants (`Final`, `Blockout`, `Systems`, `Numbers`) + `1`–`4` key badges |
| `AchievementToast` | `6:153` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=6-153 | 2 variants (`Standard` Debug Lime / `Rare` Missing-Texture Magenta `<1%`), polite ARIA live region |
| `PersistentHUD` | `6:188` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=6-188 | 2 variants (`Desktop 1440×40`, `Mobile 390×44`), tabular coords, telemetry, Fast Travel, Recruiter, Pause |
| `ProjectTile` | `6:261` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=6-261 | 2 variants (`Graybox` default vs `Textured` paint-reveal) + `Illustrative` + `Read [NEEDS]` + un-gated CTA |
| `PauseMenu` | `6:262` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=6-262 | Modal (`840px`) with all 7 required tabs (`Graphics`, `Sound`, `Motion`, `Controls`, `Access`, `Fast travel`, `Résumé`) |
| `CaseStudy/Snapshot` | `6:326` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=6-326 | `1280px` 8-column metadata bar supporting honest `[[NEEDS]]` slots |
| `CaseStudy/CoreLoop` | `6:351` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=6-351 | `1280px` editable vector Core Loop diagram (never a screenshot) |
| `CaseStudy/IterationDiff` | `6:377` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=6-377 | `1280px` two-column `What testers did` vs `What I changed` diff card |
| `Motion Specs — Emil Kowalski Baseline` | `8:564` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=8-564 | `1600×1526` full motion spec board (4 tiers, SVG easing/spring curves, `scale(0.94->1.0)`, press `0.97`, interruptibility, portal storyboard, Reduced Motion/Calm/flash safety) |

---

## 4. Key Screens Inventory (Page 3: `3:3`)

| # | Screen Frame | Node ID | Deep Link | Verification Status |
|---|---|---|---|---|
| 01 | `01 · Boot & Calibration (1440×900)` | `7:2` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=7-2 | **Visually verified** via `get_screenshot` (`01-boot.png`) |
| 02 | `02 · Title Screen — PRESS START (1440×900)` | `7:64` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=7-64 | **Visually verified** via `get_screenshot` (`02-title.png`) |
| 03 | `03 · Overworld Still — Blockout -> Spatial Paint Reveal (1440×900)` | `7:135` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=7-135 | **Visually verified** via `get_screenshot` (`03-overworld.png`) |
| 04 | `04 · Case Study — Thunder Warrior Desktop (1440)` | `7:272` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=7-272 | **Visually verified** via `get_screenshot` (`04-case-study-desktop.png`) |
| 05 | `05 · Case Study — Thunder Warrior Mobile (390)` | `7:456` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=7-456 | **Visually verified** via `get_screenshot` (`05-case-study-mobile.png`) |
| 06 | `06 · Recruiter Mode — ?mode=fast Light High-Contrast (1440)` | `7:525` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=7-525 | **Structurally verified** (Plugin API return IDs/bounds + Light palette verified on `01-foundations-fixed.png`); screenshot blocked by Starter-plan MCP rate limit |
| 07 | `07 · Systems Lab (/lab, 1440)` | `8:217` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=8-217 | **Structurally verified** (Plugin API IDs/bounds); visual verification deferred to Phase 6 Playwright browser audit |
| 08 | `08 · Save File (/about, 1440)` | `8:312` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=8-312 | **Structurally verified** (Plugin API IDs/bounds); visual verification deferred to Phase 6 Playwright browser audit |
| 09 | `09 · Player Profile (/playing, 1440)` | `8:393` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=8-393 | **Structurally verified** (Plugin API IDs/bounds); visual verification deferred to Phase 6 Playwright browser audit |
| 10 | `10 · Contact — Continue? (/contact, 1440)` | `8:455` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=8-455 | **Structurally verified** (Plugin API IDs/bounds); visual verification deferred to Phase 6 Playwright browser audit |
| 11 | `11 · 404 — Level Not Found (1440×900)` | `8:511` | https://www.figma.com/design/pKTOE55aCwCaOYO37k0JG1?node-id=8-511 | **Structurally verified** (Plugin API IDs/bounds); visual verification deferred to Phase 6 Playwright browser audit |

*Additional visually verified screenshots:* `01-foundations-fixed.png` (`3:110`, post-fix verified after `01b-fix-foundations.js` resolved inherited auto-layout white fills and `radius/full` preview clipping), `02-project-tile.png` (`6:261`), `02-pause-menu.png` (`6:262`), `02-hud.png` (`6:188`).

---

## 5. Impeccable Visual Critique & Phase 3/4 Code Directives

`⚠️ DEGRADED: single-context (Figma static design review via get_screenshot across 9 frames; automated DOM detector & live browser overlay run in Phase 6)`

### 5.1 Design Specificity & §2 Anti-Slop Audit

- **Verdict:** **High specificity — authored strictly for THE PLAYTEST.** The matte clay-concrete blockout-to-texture drafting system, 1.0 m measurement grid, tabular mono coordinates, 8 distinct world palettes, and generic 4-button gamepad diamond could not belong to an unrelated SaaS template or cloned playable portfolio.
- **§2 Anti-Slop Checklist:**
  - Purple-to-blue gradients / violet washes: **0**
  - Glassmorphism blur stacks: **0**
  - Generic bento grids: **0**
  - Inter / Roboto / Space Grotesk hero type: **0** (all text rendered natively in `Bricolage Grotesque`, `IBM Plex Sans`, `Fragment Mono`, and rare `Silkscreen`)
  - Neon-cyberpunk clichés: **0**
  - Emoji used as icons: **0** (7 custom 24×24 drafting SVGs)
  - Trademarked console logos (Xbox/PS/Nintendo): **0**
  - Fake testimonials / lorem ipsum / banned words (`passionate`, `seamless`, `elevate`, `unleash`, `cutting-edge`, `synergy`): **0**
  - Missing-Texture Magenta guardrail (`< 1%` viewport): **Honored** (used solely on rare achievement accent bar, 404 tiny 48×48 missing-texture checker, and DEV ONLY fixture banner)

### 5.2 Nielsen's 10 Heuristics Score (Static Design Assessment)

| # | Heuristic | Score | Key Finding |
|---|---|---|---|
| 1 | Visibility of System Status | 3 | Live HUD coords, GPU tier, painted %, and real chunk readout excel; Title Screen HUD instance (`7:64`) showed Overworld sample telemetry instead of `00 // TITLE` |
| 2 | Match System / Real World | 4 | Drafting grid, `Blockout -> Texture`, `Design X-ray`, and honest `[[NEEDS]]` speak game-designer language fluently |
| 3 | User Control and Freedom | 4 | Un-gated `Recruiter mode (?mode=fast)`, `Skip to portfolio`, `Calm mode`, `Pause [Esc]`, and parallel DOM Fast Travel visible at every entry point |
| 4 | Consistency and Standards | 3 | Strong token/component consistency; minor spacing collisions in `03-overworld` and `04/05` caught below |
| 5 | Error Prevention | 3 | Client IP `Illustrative` guardrails and non-blocking `Continue?` countdown prevent confusion; runtime form validation verifies in Phase 3/6 |
| 6 | Recognition Rather Than Recall | 4 | Explicit keycap labels (`[ESC]`, `[/]`, `1–4`), labeled icons, and device-adaptive generic input hints eliminate guesswork |
| 7 | Flexibility and Efficiency | 4 | Keyboard shortcuts, Fast Travel, and instant `?mode=fast` Recruiter bypass serve both impatient recruiters and power users |
| 8 | Aesthetic and Minimalist Design | 3 | Strong restraint overall; Boot screen (`7:2`) has two solid lime primary CTAs competing slightly, and Overworld (`7:135`) included an internal spec badge on the hint row |
| 9 | Error Recovery | 4 | 404 screen (`8:511`) offers instant checkpoint recovery to `/` and `/work` with clear plain-language copy |
| 10 | Help and Documentation | `n/a` | Experience/portfolio surface; inline contextual hints and Pause Menu tabs cover guidance |
| **Total** | | **32/36 (89% — Good / Near-Excellent)** | **Zero architectural flaws; 5 concrete visual-polish fixes handed directly to Phase 3/4 code** |

### 5.3 Persona Red Flags Walk-Through

- **Studio Recruiter ("Alex" — Impatient, <30s budget):** Passes cleanly on Boot (`Recruiter mode` upfront) and Title (`Skip to portfolio` + `Recruiter mode`). **Red flag to fix in code:** On Boot (`7:2`), two solid `#C6F432` buttons compete — demote the top-right Recruiter button to a crisp `--color-accent-tint` chip so the hierarchy stays unambiguous while remaining instant.
- **Fellow Game Designer ("Riley" — Systems Inspector):** Loves `Design X-ray`, `Core Loop`, `Iteration Log`, and `Systems Lab` JSON export. **Red flag caught in `04-case-study-desktop.png`:** The bottom row of the Toy Shell clipped the `Design note` chip because `[ILLUSTRATIVE]` was repeated on every power-up card.
- **Accessibility / Mobile User ("Sam" & "Casey" — 390px / Keyboard):** Tap targets meet `>=44px` and Focus halos are verified AAA. **Red flag caught in `05-case-study-mobile.png`:** Right column of the 2×2 mobile `Design X-ray` row clipped ~8px on the right edge in Figma auto-layout.

### 5.4 Priority Visual Fixes -> Mandatory Phase 3 / Phase 4 Code Directives

Because Figma Starter MCP hit its rate limit immediately after capturing Screens `01`–`05`, these 5 real screenshot defects were NOT hidden — every single one is handed directly to `web-architect` and Phase 4 as a binding implementation directive (verified via Playwright screenshots in Phase 6):

1. **[P1] Case Study Desktop Toy Footer Overflow (`04-case-study-desktop.png`, `7:272`):**
   - **Defect:** Repeating `[ILLUSTRATIVE]` inside all 3 power-up roulette cards pushed `DESIGN NOTE` past the right edge of the toy container.
   - **Code Fix (`ToySlot.tsx` / `ThunderWarriorToy`):** Display the `Illustrative` badge ONCE in the toy header bar, keep roulette card labels concise (`+2 Ricochet`, `Arc Split`, `Static Shield`), and place the `Design note` hotspot button in a wrapping flex row (`flex-wrap: wrap; gap: 8px 16px`) so zero text ever clips.
2. **[P1] Mobile 390px 2×2 Design X-ray Right-Edge Clip (`05-case-study-mobile.png`, `7:456`):**
   - **Defect:** Right-column buttons (`2 Blockout`, `4 Numbers`) slightly overflowed the `16px` right margin on `390px`.
   - **Code Fix (`DesignXraySwitch.tsx`):** Use `display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-2); width: 100%; box-sizing: border-box;` on mobile (`< 640px`), keeping every button `min-height: 44px` inside exact equal `16px` L/R margins down to `320px`.
3. **[P1] Overworld Hint Row Badge Clip & Fast Travel Row 06 Tightness (`03-overworld.png`, `7:135`):**
   - **Defect:** Internal label `INTERPRETATION A // SPATIAL PAINT REVEAL` clipped on the right of the Overworld hint bar, and Fast Travel row `06 Press Start to Play` sat flush against `BYOG 22 3RD · GRAY-BOX`.
   - **Code Fix (`OverworldView` & `FastTravelModal.tsx`):** Omit internal ADR labels from runtime UI (show only Karthic's hint with `flex-wrap: wrap`). In Fast Travel list rows, give the title `min-width: 0; flex: 1` with `gap: 12px`, and keep the right pill concise (`PAINTED` / `GRAY-BOX`) with track metadata underneath.
4. **[P2] HUD `Crosshair` Icon 2px Bottom Clip (`02-hud.png`, `6:188`) & Title Telemetry State (`02-title.png`, `7:64`):**
   - **Defect:** Scaling the `24×24` `Icon/Crosshair` component down to `16×16` clipped its bottom tick by ~2px, and the static Title Screen HUD instance showed sample Overworld coordinates (`01 // THUNDER WARRIOR`).
   - **Code Fix (`PersistentHUD.tsx` & `CrosshairIcon.tsx`):** Author the HUD crosshair cleanly at `16×16` (`viewBox="0 0 16 16"`, `shrink-0`) with `gap: 8px`, and bind HUD zone/painted/timer values dynamically from Zustand (`00 // TITLE` on initial title screen).
5. **[P3] Boot Screen Dual Primary CTA Competition (`01-boot.png`, `7:2`):**
   - **Defect:** Both top-right `Recruiter mode (?mode=fast)` and panel `Enter playtest ->` used solid `#C6F432` fills simultaneously.
   - **Code Fix (`BootCalibration.tsx`):** Reserve solid `--color-accent` fill for `Enter playtest ->` and style the top-right `Recruiter mode (?mode=fast)` exit as a high-contrast `--color-accent-tint` bordered pill matching `PersistentHUD`.

---

## 6. Verification & Change Log

- **Shipped:** Complete Figma file (`pKTOE55aCwCaOYO37k0JG1`) with 5 variable collections (84 variables, explicit scopes, WEB `var(--...)` syntax), 13 Text Styles, 4 Effect Styles, 17 reusable components/sets, 11 Desktop & Mobile screens, full Emil Kowalski Motion Specs board, 9 inspected screenshots, and this handoff + critique report.
- **Fixed in Figma during Phase 2:** Cleared 90 inherited default white auto-layout fills and replaced clipped `9999px` radius card corners with dedicated `36×36` preview swatches (`01b-fix-foundations.js` -> verified clean in `01-foundations-fixed.png`).
- **Unverified visually in Figma (due to Starter-plan MCP call cap):** Screens `06`–`11` and `Motion Specs` (`8:564`) are structurally verified via Plugin API return IDs/bounds and will be visually audited at all 5 breakpoints (`1440`, `1024`, `768`, `390`, `320`) in the Phase 6 live Playwright + Impeccable critique pass.
