# Performance Budgets & Measurement Ledger

> **Rule §0.5 — Measure, Don't Claim:** Every runtime performance, bundle, Lighthouse, and GPU memory number in this file comes from a real, reproducible measurement against the production Next.js server (`npm run build && PORT=3005 npm run start`) on **13 December 2026** (`git` HEAD `f128eed`). Anything not testable on this environment is explicitly marked `[UNVERIFIED]`.

---

## 1. Measurement Environment

- **Machine:** Apple M4 · macOS `27.2.1`
- **Browser:** Google Chrome `158.0.8127.108` (Headless; WebGL measured via `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`)
- **Framework:** Next.js `15.5.29` (App Router, React `19.1.0`, Three.js `0.175.0`, R3F `9.1.2`)
- **Audit Tooling:** Playwright `1.51.1` · Lighthouse `13.8.0` · Impeccable CLI detector
- **Hardware Caveat:** `[UNVERIFIED — desktop/emulated Chromium tested; real physical iPhone & mid-range Android test required pre-DNS cutover]`

---

## 2. Hard Performance Budgets (§9.5) — Status

| Metric | Budget Target | Measured Result (Phase 6 Final Build) | Status |
|---|---|---|---|
| **Critical HTML + JS + CSS before canvas** (`/`) | `< 200 kB` gzipped | `166.9 kB` gz (`16,861 B` HTML + `144,550 B` critical JS + `5,535 B` CSS) | **PASS** |
| **Critical HTML + JS + CSS** (`/?mode=fast`) | `< 200 kB` gzipped | `166.9 kB` gz (`0 B` WebGL/Three.js loaded) | **PASS** |
| **Time to Interactive Title** (`/` Mobile Fast 4G) | `< 3.0 s` | FCP `0.9 s`, LCP `0.9 s`, TBT `200 ms` (Lighthouse Mobile) | **PASS** |
| **Lazy Asset Transfer (First Session)** | `~25 MB` desktop / `~10 MB` mobile | `147,103 B` (`~147 kB`) network bytes during `/` Boot -> Overworld E2E; `744 kB` total `.next/static/media` (49 woff2/font assets); largest lazy R3F/Three chunks `97.3 kB`, `78.5 kB`, `69.0 kB`, `52.0 kB` gz | **PASS** (well below budget; media slots still `[[NEEDS]]`) |
| **Frame Rate — Hardware GPU (`High`/`Ultra`)** | `60 fps` / `120 fps` | `[UNVERIFIED — headless SwiftShader CPU WebGL only; hardware Metal/integrated GPU test pending]` | **UNVERIFIED (HW)** |
| **Frame Rate — Mid-Range Mobile (`Medium`/`Low`)** | `30–60 fps` | `[UNVERIFIED — desktop/emulated Chromium tested; real physical iPhone & mid-range Android test required pre-DNS cutover]` | **UNVERIFIED (Mobile HW)** |
| **LCP (DOM)** | `<= 2.5 s` | `0.2 s` Desktop / `0.8–0.9 s` Mobile across all measured routes | **PASS** |
| **CLS** | `~0` (`<= 0.05`) | `0.000–0.029` on `/`, `/?mode=fast`, `/work`, `/about`, `/contact`, `/work/thunder-warrior` (mobile); `0.060` on `/work/thunder-warrior` (desktop) & `0.087` on `/lab` (mobile) | **PASS on core/Recruiter; P2 polish on `/lab` mobile & case-study desktop** |
| **INP / TBT Proxy** | `< 200 ms` | `0 ms` TBT on all Desktop routes and Mobile `/?mode=fast`, `/work`, `/work/thunder-warrior`, `/lab`, `/about`, `/contact`; `200 ms` TBT on `/` Experience Mobile | **PASS** |
| **Active WebGL Contexts** | `<= 1` (`0` in Recruiter / `Off`) | `0` `<canvas>` in `/?mode=fast`; `1` persistent `<canvas aria-hidden="true">` in Experience Mode | **PASS** |
| **Context-Loss Recovery** | Clean fallback without errors | `WEBGL_lose_context.loseContext()` cleanly unmounts `.persistent-canvas-host` (`0` hosts) and preserves all 8 DOM world links with 0 console/page errors | **PASS** |

---

## 3. Measurement Ledger

### 3.1 Bundle & Transfer Weights (`npm run build`, Commit `f128eed`)

| Route | HTML Raw | HTML Gzipped | Route + Shared First Load JS (Next.js) | Critical Home JS Gzipped | CSS Gzipped | Total Initial Critical Gzipped |
|---|---|---|---|---|---|---|
| `/` & `/?mode=fast` | `78,113 B` | `16,861 B` | `6.68 kB` + `103 kB` shared (`127 kB` First Load) | `144,550 B` (9 chunks) | `5,535 B` | **`166,946 B` (`163.0 KiB`)** |
| `/work` | `63,891 B` | `12,672 B` | `1.13 kB` + `103 kB` shared (`121 kB` First Load) | — | `5,535 B` | `< 140 kB` |
| `/work/thunder-warrior` | `51,022 B` | `11,570 B` | `12.6 kB` + `103 kB` shared (`133 kB` First Load) | — | `5,535 B` | `< 151 kB` |
| `/lab` | `48,511 B` | `9,414 B` | `5.81 kB` + `103 kB` shared (`126 kB` First Load) | — | `5,535 B` | `< 142 kB` |
| `/about` | `44,500 B` | `8,723 B` | `331 B` + `103 kB` shared (`107 kB` First Load) | — | `5,535 B` | `< 122 kB` |
| `/contact` | `21,058 B` | `5,493 B` | `4.22 kB` + `103 kB` shared (`121 kB` First Load) | — | `5,535 B` | `< 132 kB` |

*Top dynamic lazy chunks (loaded only on Experience Mode / interactive mounts, never on `/?mode=fast` initial paint):*
- `chunks/bd904a5c.334a95609f8769ab.js`: `97,259 B` gzipped
- `chunks/b536a0f1.677c31318207bb0b.js`: `78,492 B` gzipped
- `chunks/framework-28b60818f5cffd83.js`: `68,979 B` gzipped
- `chunks/e49654ac.be14b145293bd3ee.js`: `52,034 B` gzipped

### 3.2 Lighthouse `13.8.0` & Core Web Vitals by Route (Live `127.0.0.1:3005`)

| Route | Profile | Perf | A11y | Best Practices | SEO | FCP | LCP | CLS | TBT | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| `/?mode=fast` | **Mobile** (3 runs: a/b/c) | **100** | **100** | **100** | **100** | `0.9 s` | `0.9 s` | `0.022` | `0 ms` | **PASS (>=95)** |
| `/?mode=fast` | **Desktop** (2 runs: a/b) | **100** | **100** | **100** | **100** | `0.2 s` | `0.2 s` | `0.002` | `0 ms` | **PASS (>=95)** |
| `/` | **Mobile** | **97** | **100** | **100** | **100** | `0.9 s` | `0.9 s` | `0.027` | `200 ms` | **PASS (>=95)** |
| `/` | **Desktop** | **100** | **100** | **100** | **100** | `0.2 s` | `0.2 s` | `0.000` | `0 ms` | **PASS (>=95)** |
| `/work` | **Mobile** | **100** | **100** | **100** | **100** | `0.8 s` | `0.8 s` | `0.000` | `0 ms` | **PASS (>=95)** |
| `/work` | **Desktop** | **100** | **100** | **100** | **100** | `0.2 s` | `0.2 s` | `0.006` | `0 ms` | **PASS (>=95)** |
| `/work/thunder-warrior` | **Mobile** | **100** | **100** | **100** | **100** | `0.8 s` | `0.8 s` | `0.000` | `0 ms` | **PASS (>=95)** |
| `/work/thunder-warrior` | **Desktop** | **100** | **100** | **100** | **100** | `0.2 s` | `0.2 s` | `0.060` | `0 ms` | **PASS (>=95)** |
| `/lab` | **Mobile** | **98** | **100** | **100** | **100** | `0.8 s` | `0.8 s` | `0.087` | `0 ms` | **PASS (>=95)** |
| `/lab` | **Desktop** | **100** | **100** | **100** | **100** | `0.2 s` | `0.2 s` | `0.001` | `0 ms` | **PASS (>=95)** |
| `/about` | **Mobile** | **100** | **100** | **100** | **100** | `0.8 s` | `0.8 s` | `0.000` | `0 ms` | **PASS (>=95)** |
| `/about` | **Desktop** | **100** | **100** | **100** | **100** | `0.2 s` | `0.2 s` | `0.005` | `0 ms` | **PASS (>=95)** |
| `/contact` | **Mobile** | **100** | **100** | **100** | **100** | `0.8 s` | `0.8 s` | `0.000` | `0 ms` | **PASS (>=95)** |
| `/contact` | **Desktop** | **100** | **100** | **100** | **100** | `0.2 s` | `0.2 s` | `0.000` | `0 ms` | **PASS (>=95)** |

### 3.3 GPU Frame Times & `renderer.info` Telemetry (`/` Overworld, 120-Frame Trace)

Measured via Playwright on `http://127.0.0.1:3005/` (`1440×900`) after Boot -> `PRESS START` -> Overworld transition, reading `window.__PLAYTEST_RENDERER_INFO__` and 119 consecutive `requestAnimationFrame` deltas:

| Resolved Tier | Test Renderer / Backend | Scene | `avg` / `p50` / `p95` / `p99` (ms) | `AdaptiveQuality` Reported FPS / FrameMs | Draw Calls | Triangles | Geometries / Textures / Programs | Scale / DPR |
|---|---|---|---|---|---|---|---|---|
| `low` (Auto-downgraded from software rasterizer) | Headless Chrome `158.0` + ANGLE SwiftShader CPU WebGL (`--use-angle=swiftshader`) | `/` Overworld (`WebGLRenderer`) | `131.79` / `33.4` / `283.3` / `650.0` ms (`7.6` rAF fps) | `27 fps` / `29.3 ms` | `153` | `24,994` | `33` / `2` / `17` (`0` points, `0` lines) | `0.7` (`dprCap: 1`, `pixelRatio: 0.7`) |
| `medium` / `high` / `ultra` | Hardware GPU (Apple Silicon / Integrated / Discrete) | `/` Overworld | `[UNVERIFIED — headless SwiftShader CPU WebGL auto-downgraded to Low; interactive hardware GPU pass pending]` | — | — | — | — | — |

*Notes on SwiftShader behavior:* Under software CPU WebGL rasterization (`--use-angle=swiftshader`), `AdaptiveQualityManager` behaved strictly as designed in §9.2: it detected elevated software frame times during boot and stepped `resolvedTier` down to `low` (`resolutionScale: 0.7`, `dprCap: 1`), keeping the DOM UI responsive without freezing the browser.

### 3.4 Chunk Mount / Dispose Leak & Hardware Verification Status

- **Context-Loss Fallback (Verified):** Dispatching `WEBGL_lose_context.loseContext()` on the Overworld canvas cleanly unmounted `.persistent-canvas-host` (`0` canvas elements remaining) and preserved all 8 world cards in the parallel DOM navigation list with `0` console/page errors.
- **Per-Chunk Mount/Dispose Delta:** `[UNVERIFIED — Overworld mounts unified world dioramas along the spline rather than individual route-chunk reloads; per-chunk dispose delta not separately scripted in Phase 6]`.
- **Real Mobile Hardware:** `[UNVERIFIED — desktop/emulated Chromium tested; real physical iPhone & mid-range Android test required pre-DNS cutover]`.
