# Performance Budgets & Measurement Ledger

> **Rule §0.5 — Measure, Don't Claim:** Every runtime performance, bundle, Lighthouse, and GPU memory number in this file MUST come from a real, reproducible measurement. Until Phase 3/4/6 builds are instrumented and measured, every metric stays explicitly marked `[UNMEASURED — pending Phase 3/4]`. **Never fabricate or estimate numbers.**

---

## 1. Hard Performance Budgets (§9.5)

| Metric | Budget Target | Applies To | Status |
|---|---|---|---|
| **Critical HTML + JS before canvas** | `< 200 kB` gzipped | Initial route load (`/`, `/?mode=fast`, `/work`) | `[UNMEASURED — pending Phase 3]` |
| **Time to Interactive Title** | `< 3.0 s` | Mid-range laptop, Fast 4G throttling (`/`) | `[UNMEASURED — pending Phase 3/4]` |
| **Lazy Asset Transfer (First Session)** | `~25 MB` desktop / `~10 MB` mobile | Cumulative media, MSDF fonts, 3D chunks | `[UNMEASURED — pending Phase 4]` |
| **Frame Rate — Mid-Range Integrated GPU (`High`)** | `60 fps` (`<= 16.67 ms/frame`) | Persistent R3F Overworld & active Toys | `[UNMEASURED — pending Phase 4]` |
| **Frame Rate — High-Refresh Display (`High`/`Ultra`)** | `120 fps` (`<= 8.33 ms/frame`) where display allows | Apple Silicon / discrete GPU | `[UNMEASURED — pending Phase 4]` |
| **Frame Rate — Mid-Range Mobile (`Medium`/`Low`)** | `30–60 fps` (`<= 33.3 ms/frame`) | Mobile Safari / Chrome Android | `[UNMEASURED — pending Phase 4]` |
| **LCP (DOM)** | `<= 2.5 s` | All SSR routes & Recruiter Mode | `[UNMEASURED — pending Phase 3]` |
| **CLS** | `~0` (`<= 0.05`) | All routes, desktop & mobile | `[UNMEASURED — pending Phase 3]` |
| **INP** | `< 200 ms` | All interactive controls, Pause Menu, Toys, Lab | `[UNMEASURED — pending Phase 3/4]` |
| **Active WebGL Contexts** | `<= 1` persistent context (`0` in Recruiter / `Off`) | Entire SPA session | `[UNMEASURED — pending Phase 4]` |
| **Chunk Unload Leak Delta** | `0` leaked geometries/textures after `.dispose()` | Overworld chunk enter -> exit -> return | `[UNMEASURED — pending Phase 4]` |

---

## 2. Reproducible Measurement Protocol

All measurements captured in Phase 3, Phase 4, and Phase 6 must record machine hardware, browser version, commit SHA, and viewport size alongside the numbers.

### 2.1 Bundle & Transfer Size Audit (Phase 3+)
1. Run production build (`npm run build`).
2. Measure exact gzipped bytes of initial HTML + entry JS + CSS chunks loaded before dynamic canvas import (`gzip -c <chunk> | wc -c`), verifying `< 200 kB` gzipped.
3. Measure total lazy transfer weight during a 60-second simulated desktop (`1440x900`) and mobile (`390x844`) Playwright session across Overworld + 2 Toys.

### 2.2 Lighthouse & Core Web Vitals (Phase 3 & Phase 6)
- Run Lighthouse (Desktop `1440x900` & Mobile `390x844`, Fast 4G, 4x CPU slowdown) against production build served locally on `127.0.0.1`:
  - `/?mode=fast` (Recruiter Mode — zero WebGL)
  - `/` (Experience Mode Boot -> Title)
  - `/work` (Level Select)
  - `/work/thunder-warrior` (Representative Case Study)
  - `/lab` (Systems Lab)
  - `/about` (Save File)
  - `/contact` (Continue?)
- Record Performance, Accessibility, Best Practices, SEO scores, plus LCP, CLS, TBT/INP.

### 2.3 GPU Frame-Time & `renderer.info` Telemetry (Phase 4 & Phase 6)
1. Capture the 60-frame Boot calibration benchmark output (`avgMs`, `p95Ms`, selected tier).
2. Capture a 10-second steady-state frame trace on the Overworld and inside each of the 8 project toys across `Low`, `Medium`, `High`, and `Ultra` tiers:
   - `p50`, `p95`, `p99` frame times (`ms`) and dropped frame count.
   - `renderer.info.render` (`calls`, `triangles`, `points`, `lines`).
   - `renderer.info.memory` (`geometries`, `textures`) and `renderer.info.programs.length`.
3. **Disposal Leak Check:** Record baseline `renderer.info.memory` in Overworld -> enter & texture Project World -> exit chunk & trigger `.dispose()` -> verify `geometries` and `textures` return to baseline (`delta === 0`).
4. **Visibility & Context-Loss Check:** Verify `requestAnimationFrame` pauses cleanly on `document.hidden === true`, and simulate `WEBGL_lose_context` to verify graceful fallback to Recruiter/DOM UI without errors.

### 2.4 Motion & Accessibility Verification (Phase 5 & Phase 6)
- Run `review-animations` audit and Chrome DevTools 2x–5x slow-motion inspection on every Tier 2–4 animation.
- Verify `prefers-reduced-motion: reduce` and **Calm Mode** stop all ambient 3D drift, stay `<= 3 flashes/sec`, and preserve readability.

---

## 3. Measurement Ledger

### 3.1 Bundle & Transfer Weights

| Build Milestone | Commit / Date | Critical HTML+JS+CSS (gzipped) | First-Session Lazy Assets (Desktop) | First-Session Lazy Assets (Mobile) | Status |
|---|---|---|---|---|---|
| Phase 3 — Recruiter Mode & Shell | `[UNMEASURED — pending Phase 3]` | `[UNMEASURED — pending Phase 3]` | `[UNMEASURED — pending Phase 3]` | `[UNMEASURED — pending Phase 3]` | Pending |
| Phase 4 — Overworld & 8 Toys | `[UNMEASURED — pending Phase 4]` | `[UNMEASURED — pending Phase 4]` | `[UNMEASURED — pending Phase 4]` | `[UNMEASURED — pending Phase 4]` | Pending |
| Phase 6 — Final Hardened Build | `[UNMEASURED — pending Phase 6]` | `[UNMEASURED — pending Phase 6]` | `[UNMEASURED — pending Phase 6]` | `[UNMEASURED — pending Phase 6]` | Pending |

### 3.2 Lighthouse & Core Web Vitals by Route

| Route | Profile | Perf | A11y | Best Practices | SEO | LCP | CLS | INP / TBT | Status |
|---|---|---|---|---|---|---|---|---|---|
| `/?mode=fast` | Mobile / Desktop | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | Pending |
| `/` | Mobile / Desktop | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | Pending |
| `/work` | Mobile / Desktop | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | Pending |
| `/work/thunder-warrior` | Mobile / Desktop | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | Pending |
| `/lab` | Mobile / Desktop | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | Pending |
| `/about` | Mobile / Desktop | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | Pending |
| `/contact` | Mobile / Desktop | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | Pending |

### 3.3 GPU Frame Times & `renderer.info` by Quality Tier

| Quality Tier | Test Device / GPU | Scene | `p50` / `p95` / `p99` (ms) | Draw Calls | Triangles | Geometries | Textures | Status |
|---|---|---|---|---|---|---|---|---|
| `Low` | `[UNMEASURED — pending Phase 3/4]` | Overworld | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | Pending |
| `Medium` | `[UNMEASURED — pending Phase 3/4]` | Overworld | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | Pending |
| `High` | `[UNMEASURED — pending Phase 3/4]` | Overworld | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | Pending |
| `Ultra` | `[UNMEASURED — pending Phase 3/4]` | Overworld | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | Pending |

### 3.4 Chunk Mount / Dispose Leak Audit

| World Chunk (`slug`) | Baseline (`geom / tex`) | Loaded (`geom / tex`) | After Dispose (`geom / tex`) | Leak Delta | Status |
|---|---|---|---|---|---|
| `thunder-warrior` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | Pending |
| `soccer-super-striker` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | Pending |
| `teli-x-pot` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | Pending |
| `root-in-love` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | Pending |
| `bone-voyage` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | Pending |
| `press-start-to-play` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | Pending |
| `top-of-tetris` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | Pending |
| `moon-is-cheese` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | `[UNMEASURED — pending Phase 3/4]` | Pending |
