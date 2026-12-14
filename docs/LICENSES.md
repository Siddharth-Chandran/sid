# Licenses, Attribution & Media Provenance

> **Compliance Rule (§2):** Original or properly licensed assets, fonts, packages, and audio only. **Never hotlink the old Framer CDN.** Client work (*Thunder Warrior* and *Soccer Super Striker*) uses publicly released material only and recreates mechanics strictly as **Illustrative** toys with invented values.

---

## 1. Self-Hosted Typography (SIL Open Font License 1.1)

All fonts are self-hosted and bundled into the build via `@fontsource` WOFF2 packages (imported in [src/app/layout.tsx](file:///Users/sidchan/Projects/kichu-portfio/src/app/layout.tsx)) with zero third-party Google Fonts runtime requests.

| Package | Font Family & Role | Installed Version | Designer / Foundry | License (`SPDX`) |
|---|---|---|---|---|
| `@fontsource-variable/bricolage-grotesque` | `Bricolage Grotesque` — Display (variable 400–800) | `5.3.2` | Mathieu Triay / Atelier Anchor | `OFL-1.1` |
| `@fontsource/ibm-plex-sans` | `IBM Plex Sans` — Reading Body (400, 500, 600) | `5.3.1` | IBM Corp. | `OFL-1.1` |
| `@fontsource/fragment-mono` | `Fragment Mono` — Technical Monospace (tabular HUD) | `5.3.1` | Wei Huang | `OFL-1.1` |
| `@fontsource/silkscreen` | `Silkscreen` — Restrained Pixel Accent (rare retro badges) | `5.3.1` | Jason Kottke | `OFL-1.1` |
| `system-ui` (OS Native) | `Readable` Accessibility Mode | Native | OS Vendor | System |

---

## 2. Open-Source & Third-Party Packages (Audited against `package.json`)

Versions and `SPDX` licenses below were audited directly against `package.json` and installed `node_modules/*/package.json` metadata.

### 2.1 Runtime Dependencies

| Package | Installed Version | Purpose | License (`SPDX`) | Notes |
|---|---|---|---|---|
| `next` | `15.5.29` | App Router framework, SSR, and API routes | `MIT` | — |
| `react` | `19.3.1` | UI component runtime | `MIT` | — |
| `react-dom` | `19.3.1` | DOM renderer | `MIT` | — |
| `three` | `0.175.0` | 3D rendering engine (`WebGLRenderer` / TSL) | `MIT` | — |
| `@react-three/fiber` | `9.8.2` | Declarative Three.js React renderer | `MIT` | — |
| `@react-three/drei` | `10.7.9` | R3F helpers (includes `troika-three-text` under `MIT`) | `MIT` | — |
| `gsap` | `3.15.1` | Timeline choreography & `ScrollTrigger` spline | **GSAP Standard "No Charge" License** | `https://gsap.com/standard-license`. Free for personal/commercial portfolios and sites not reselling a paid multi-user product using GSAP. |
| `lenis` | `1.3.30` | Smooth scroll for Overworld spline | `MIT` | Scoped to Experience Overworld only |
| `zustand` | `5.1.0` | Playtest telemetry, quality tier & UI state store | `MIT` | — |
| `zod` | `3.25.76` | `/api/contact` payload validation | `MIT` | — |

### 2.2 Development & Verification Dependencies

| Package | Installed Version | Purpose | License (`SPDX`) | Notes |
|---|---|---|---|---|
| `typescript` | `5.9.3` | Static type checking | `Apache-2.0` | Dev only |
| `vitest` | `3.2.7` | Unit & integration test runner | `MIT` | Dev only |
| `@playwright/test` | `1.66.0` | Browser E2E, accessibility & layout verification | `Apache-2.0` | Dev only |
| `@vitejs/plugin-react` | `4.7.0` | React transform for Vitest | `MIT` | Dev only |
| `@types/node` | `22.20.8` | Node.js TypeScript definitions | `MIT` | Dev only |
| `@types/react` | `19.3.3` | React TypeScript definitions | `MIT` | Dev only |
| `@types/react-dom` | `19.3.0` | React DOM TypeScript definitions | `MIT` | Dev only |
| `@types/three` | `0.175.0` | Three.js TypeScript definitions | `MIT` | Dev only |

---

## 3. Original Assets, Code & Procedural Media

All items below are authored originally inside this repository for Karthic Chandran's portfolio (Copyright © Karthic Chandran, unless otherwise noted):

| Asset Category | Format / Location | IP & Trademark Guardrails |
|---|---|---|
| **Custom GLSL / TSL Shaders** | [src/components/canvas/shaders/](file:///Users/sidchan/Projects/kichu-portfio/src/components/canvas/shaders/) (clay-concrete PBR + 1.0 m grid, depth-normal outline, world-space paint-reveal mask, portal RTT) | Original code; zero copied reference-site shaders (§2 No Cloning). |
| **Custom SVG Icons & Device-Adaptive Input Glyphs** | [src/components/icons/index.tsx](file:///Users/sidchan/Projects/kichu-portfio/src/components/icons/index.tsx) (24×24, 1.5px stroke) | Original vector paths; **zero emoji** used as UI icons. Generic geometric keycaps, mouse silhouette, and generic 4-button diamond—**zero trademarked Xbox, PlayStation, or Nintendo console logos or button artwork.** |
| **Procedural Web Audio Patches** | [src/lib/audio/soundEngine.ts](file:///Users/sidchan/Projects/kichu-portfio/src/lib/audio/soundEngine.ts) (synthesized UI ticks, paint reveal wash, ambient beds, achievement chime) | Pure Web Audio API synthesis (oscillators, filtered noise, envelopes)—zero unlicensed sample packs. |
| **8 Interactive Project Toys & 5 Systems Lab Instruments** | [src/components/toys/](file:///Users/sidchan/Projects/kichu-portfio/src/components/toys/), [src/components/lab/visualizers/](file:///Users/sidchan/Projects/kichu-portfio/src/components/lab/visualizers/) | Original procedural 3D/2D simulations. Client-work toys (*Thunder Warrior*, *Soccer Super Striker*) use **invented tuning values only** and carry a visible **Illustrative** label. |

---

## 4. Karthic's Media & Document Slots (`[[NEEDS]]`)

**Strict Rule:** Never hotlink `karthicchandrane.framer.website` or Framer CDN URLs. Download and commit/host only original files supplied or explicitly approved by Karthic.

| Slot / Project | Track | Source Reference (§3) | IP Boundary | Required Local Asset(s) | Status |
|---|---|---|---|---|---|
| **Résumé PDF** | Personal | Old Google Drive link | Owned by Karthic | `public/resume/Karthic-Chandran-Game-Designer-Resume.pdf` | `[[NEEDS: résumé PDF from Karthic]]` |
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
- **Hosting:** Vercel or Cloudflare Pages (Next.js App Router).
