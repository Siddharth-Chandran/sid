# Licenses, Attribution & Media Provenance

> **Compliance Rule (§2):** Original or properly licensed assets, fonts, packages, and audio only. **Never hotlink the old Framer CDN.** Client work (*Thunder Warrior* and *Soccer Super Striker*) uses publicly released material only and recreates mechanics strictly as **Illustrative** toys with invented values.

---

## 1. Self-Hosted Typography (SIL Open Font License 1.1)

All fonts are self-hosted as subsetted `.woff2` files in `public/fonts/` with zero third-party Google Fonts runtime calls. Accompanying `OFL.txt` license files must be stored in `public/fonts/LICENSES/` during Phase 3 setup.

| Font Family | Role | Designer / Foundry | License | Local Asset Path (Phase 3) | Status |
|---|---|---|---|---|---|
| `Bricolage Grotesque` | Display (variable 400–800) | Mathieu Triay / Atelier Anchor | SIL OFL 1.1 | `public/fonts/bricolage-grotesque-var.woff2` | Planned (Phase 3 download & bundle) |
| `Fragment Mono` | Technical Monospace (tabular HUD) | Wei Huang | SIL OFL 1.1 | `public/fonts/fragment-mono-400.woff2` | Planned (Phase 3 download & bundle) |
| `IBM Plex Sans` | Reading Body (400, 500, 600) | IBM Corp. | SIL OFL 1.1 | `public/fonts/ibm-plex-sans-*.woff2` | Planned (Phase 3 download & bundle) |
| `Silkscreen` | Restrained Pixel Accent (rare retro badges) | Jason Kottke | SIL OFL 1.1 | `public/fonts/silkscreen-400.woff2` | Planned (Phase 3 download & bundle) |
| `system-ui` | `Readable` Accessibility Mode | OS Native | System | N/A | Native |

---

## 2. Open-Source Software Packages (Planned Phase 3 Stack)

Exact versions and verified `SPDX` license identifiers will be audited from `package-lock.json` / `node_modules` at Phase 3 completion.

| Package | Purpose | License | Notes |
|---|---|---|---|
| `next`, `react`, `react-dom` | App Router framework & SSR/static export | MIT | — |
| `typescript` | Static type safety | Apache-2.0 | — |
| `three` | 3D rendering engine (`WebGLRenderer` / TSL) | MIT | — |
| `@react-three/fiber`, `@react-three/drei` | Declarative Three.js React renderer & helpers | MIT | — |
| `troika-three-text` | MSDF text rendering in WebGL | MIT | Bundled via `@react-three/drei` `<Text>` |
| `zustand` | Playtest telemetry, quality tier & UI state store | MIT | — |
| `lenis` | Smooth scroll for Overworld spline | MIT | Scoped to Experience Overworld only |
| `gsap` (incl. `ScrollTrigger`) | Timeline choreography & scroll-linked spline | **GSAP / Webflow Standard "No Charge" License** | Free for personal/commercial portfolios and sites not reselling a paid multi-user product using GSAP. Verify current GSAP license text in `node_modules/gsap/LICENSE` at Phase 3 install. |
| `vitest`, `@playwright/test` | Unit, accessibility, and E2E visual/perf verification | MIT / Apache-2.0 | Dev dependencies only |

---

## 3. Original Assets, Code & Procedural Media

All items below are authored originally inside this repository for Karthic Chandran's portfolio (Copyright © Karthic Chandran, unless otherwise noted):

| Asset Category | Format / Location | IP & Trademark Guardrails |
|---|---|---|
| **Custom GLSL / TSL Shaders** | `src/shaders/` (clay-concrete PBR + grid, depth-normal outline, world-space paint-reveal mask, portal RTT) | Original code; zero copied reference-site shaders (§2 No Cloning). |
| **Custom SVG Icons & Drafting Chrome** | `src/components/icons/` (24x24, 1.5px stroke) | Original vector paths; **zero emoji** used as UI icons. |
| **Device-Adaptive Input Glyphs** | `src/components/hud/InputGlyph.tsx` | Generic geometric keycaps, mouse silhouette, and generic 4-button diamond. **Zero trademarked Xbox, PlayStation, or Nintendo console logos or button artwork.** |
| **Procedural Web Audio Patches** | `src/audio/` (synthesized UI ticks, paint reveal wash, ambient stems, achievement chime) | Pure Web Audio API synthesis (oscillators, filtered noise, envelopes) — zero unlicensed sample packs. |
| **8 Interactive Project Toys & 5 Systems Lab Instruments** | `src/toys/`, `src/lab/` | Original procedural 3D/2D simulations. Client-work toys (*Thunder Warrior*, *Soccer Super Striker*) use **invented tuning values only** and carry a visible **Illustrative** label. |

---

## 4. Karthic's Media & Document Slots (`[[NEEDS]]`)

**Strict Rule:** Never hotlink `karthicchandrane.framer.website` or Framer CDN URLs. Download and commit/host only original files supplied or explicitly approved by Karthic.

| Slot / Project | Track | Source Reference (§3) | IP Boundary | Required Local Asset(s) | Status |
|---|---|---|---|---|---|
| **Résumé PDF** | Personal | Old Google Drive link | Owned by Karthic | `public/docs/karthic-chandran-resume.pdf` | `[[NEEDS: résumé PDF from Karthic]]` |
| **01. Thunder Warrior** | **Client** (Playshifu / Terrabyte) | Android, iOS · Behance `238806049` | Publicly released media only; toy labelled **Illustrative** with invented values | High-res stills / gameplay clip (`public/media/thunder-warrior/`) | `[[NEEDS: approved public originals from Karthic]]` |
| **02. Soccer Super Striker** | **Client** (Playshifu / Terrabyte) | Android, iOS · Behance `238110815` | Publicly released media only; toy labelled **Illustrative** with invented values | High-res stills / gameplay clip (`public/media/soccer-super-striker/`) | `[[NEEDS: approved public originals from Karthic]]` |
| **03. Teli x Pot** | Personal | Behance `211227305` | Owned by Karthic (+ collaborators if any) | Stills / clip (`public/media/teli-x-pot/`) | `[[NEEDS: originals & credits from Karthic]]` |
| **04. Root In Love** | Jam | YouTube `fnwV7gF-YgM` + 16 images/GIFs | Jam team / Karthic | 16 original stills/GIFs + YouTube embed consent (`public/media/root-in-love/`) | `[[NEEDS: 16 original files from Karthic (no Framer CDN)]]` |
| **05. Bone Voyage** | Jam | Behance `207379233` | Jam team / Karthic | Stills / clip (`public/media/bone-voyage/`) | `[[NEEDS: originals & credits from Karthic]]` |
| **06. Press Start to Play** | Jam (BYOG 2022, 3rd prize) | Behance `158962211` | Jam team / Karthic | Stills / clip (`public/media/press-start-to-play/`) | `[[NEEDS: originals & credits from Karthic]]` |
| **07. Top of Tetris** | Jam (BYOG 2025) | `sangeeth.itch.io/byog-2025` | Teammate's itch.io page — confirm credit & usage rights | Stills / clip (`public/media/top-of-tetris/`) | `[[NEEDS: teammate credit confirmation & originals]]` |
| **08. Moon is Cheese** | Personal | Behance `158070871` | Owned by Karthic | Stills / clip (`public/media/moon-is-cheese/`) | `[[NEEDS: originals from Karthic]]` |
| **Art: 3D Models** | Personal | Behance `157767925` | Owned by Karthic | Optional compressed `.glb` / renders (`public/media/art/models/`) | `[[NEEDS: GLB/stills or Behance-only confirmation]]` |
| **Art: Stop Motion** | Personal | Behance `157743783` | Owned by Karthic | Optional stills / loop MP4 (`public/media/art/stop-motion/`) | `[[NEEDS: frames/video or Behance-only confirmation]]` |

---

## 5. Analytics & Hosting

- **Analytics (§10):** Cookie-less Plausible or Umami only (zero cookies, zero personal data collection, zero cross-site tracking). Session telemetry & Playtest Report remain 100% local in the visitor's browser.
- **Hosting:** Vercel or Cloudflare Pages (static export / edge delivery).
