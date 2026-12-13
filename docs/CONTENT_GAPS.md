# Content Gaps Register (`[[NEEDS]]`)

> **Rule:** Zero fabrication (§0.2). Every unknown fact, asset, metric, rule, or unapproved draft line in `content/**` is marked `[[NEEDS: ...]]` and cataloged here, mapped to the owner questions in `BRIEF_REFERENCE.md` §13 (#1–16).

---

## Summary by File

| File | Gap Category | Mapped §13 Question(s) |
|---|---|---|
| `content/en/profile.json` | Résumé PDF, phone privacy, Playshifu metrics, Xbox Game Camp year, draft positioning approval | #1, #2, #3, #11, #14 |
| `content/en/projects/01-thunder-warrior.json` | NDA/public-safe media, role, team size, duration, engine, release date, problem, pillars, levels, iteration log, outcome, design note, Behance link action type | #4, #5, #6, #10, #11 |
| `content/en/projects/02-soccer-super-striker.json` | Official spelling (`Strike` vs `Striker`), NDA/public-safe media, role, team size, duration, engine, release date, problem, pillars, levels, iteration log, outcome, design note, Behance link action type | #4, #5, #6, #9, #10, #11 |
| `content/en/projects/03-teli-x-pot.json` | Property mutation rules by player/level, media, role, team size, duration, engine, platforms, status, release date, problem, pillars, numbers, iteration log, outcome, credits, design note, Behance link action type | #5, #6, #7, #10, #11 |
| `content/en/projects/04-root-in-love.json` | 16 original images/GIFs (no Framer CDN hotlinking), role, team size, duration, engine, platforms, release date, problem, pillars, exact water/nutrient numbers, levels, iteration log, outcome, credits, design note | #5, #6, #7, #10, #11 |
| `content/en/projects/05-bone-voyage.json` | Modifiable body parts & abilities, boss details, media, role, team size, duration, engine, platforms, release date, problem, pillars, numbers, iteration log, outcome, credits, design note, Behance link action type | #5, #6, #7, #10, #11 |
| `content/en/projects/06-press-start-to-play.json` | Real comedic twist for title-screen homage, media, role, team size, engine, platforms, problem, pillars, levels, numbers, iteration log, whatIdChange, credits, design note, Behance link action type | #5, #6, #7, #8, #10, #11 |
| `content/en/projects/07-top-of-tetris.json` | Teammate credit (`sangeeth.itch.io/byog-2025`) & Karthic's exact role, media, team size, duration, engine, problem, pillars, systems, levels, numbers, iteration log, outcome, design note, itch.io link action type | #5, #6, #7, #10, #11, #12 |
| `content/en/projects/08-moon-is-cheese.json` | Media, role, team size, duration, engine, platforms, status, release date, problem, pillars, systems, levels, numbers, iteration log, outcome, credits, design note, Behance link action type | #5, #6, #7, #10, #11 |
| `content/en/projects/index.json` | Target platforms for `teli-x-pot`, `root-in-love`, `bone-voyage`, `press-start-to-play`, `moon-is-cheese` | #5 |
| `content/en/lab.json` | Two-line `shippedWorkCaption` for each of the 5 Systems Lab instruments | #15 |
| `content/en/playing.json` | Real Now Playing (<=3), Hall of Fame (<=10), genre radar, Design lessons I stole, controller preference, gaming timeline | #13 |
| `content/en/playing.dev.json` | Dev-only fixture (`__devOnly: true`); must be replaced/never shipped as live data | #13 |
| `content/en/art.json` | Self-hosted `.glb` models & titles (Behance `157767925`), stop-motion video/frames & title (Behance `157743783`) | #6, #16 |
| `content/en/achievements.json` | Owner approval of 20 draft achievement titles and descriptions (including 7 hidden) | #14 |
| `content/en/copy.json` | Owner approval of draft playtest voice copy, boot/overworld/contact/footer lines | #14 |

---

## Detailed Register Mapped to §13 Questions (#1–16)

### §13 #1 — Latest Résumé PDF
- **Gap:** Replace the old Google Drive link with a locally hosted PDF file.
- **File:** `content/en/profile.json` → `resume.gapMarker` (`localPdfPath`: `/resume/Karthic-Chandran-Game-Designer-Resume.pdf`)

### §13 #2 — Phone Number Privacy
- **Gap:** Confirm whether `+91 94005 49107` (`09400549107`) should remain in the downloadable résumé PDF only (`pdfOnly: true`) or also be displayed publicly on `/contact` and `/about`.
- **File:** `content/en/profile.json` → `contact.phoneDisplayRule.gapMarker`

### §13 #3 — NDA-Safe Metrics & Xbox Game Camp Year
- **Gap:** Provide shareable retention, completion rate, or session time figures from Terrabyte Technologies / Playshifu (if permitted under NDA), and confirm the year of the Xbox Game Studios Game Camp (Asia) recognition.
- **File:** `content/en/profile.json` → `experience[0].metricsNote`, `awards[0].year`

### §13 #4 — Client Work Public-Safe Clearance (`Thunder Warrior`, `Soccer Super Striker`)
- **Gap:** Confirm what screenshots, gameplay clips, blockouts, or public-safe system details can be shown for client projects alongside the `Illustrative` toys.
- **Files:**
  - `content/en/projects/01-thunder-warrior.json` → `mediaSlots`, `modules.systems[*].details`, `modules.numbers`
  - `content/en/projects/02-soccer-super-striker.json` → `mediaSlots`, `modules.systems[*].details`, `modules.numbers`

### §13 #5 — Missing §6.5 Case Study Fields Across All 8 Projects
- **Gap:** Missing `role`, `teamSize`, `duration`, `engine`, `platforms` (for non-store titles), `status`, `releaseDate`, `problem`, `pillars` (<=3), `levels.summary`, `iterationLog` (`observation` / `change`), `outcome.outcome`, `outcome.whatIdChange`, and `creditsAndLinks.credits[*].role`.
- **Files:**
  - `content/en/projects/index.json` (`platforms` for projects 03, 04, 05, 06, 08)
  - `content/en/projects/01-thunder-warrior.json` through `08-moon-is-cheese.json`

### §13 #6 — Original Media Assets (Never Hotlink Framer CDN)
- **Gap:** Obtain original videos, screenshots, GIFs, and blockout images for all 8 projects (specifically the 16 images/GIFs from `/rootinlove` plus Behance galleries `238806049`, `238110815`, `211227305`, `207379233`, `158962211`, `158070871`, and `157767925` / `157743783`).
- **Files:**
  - `content/en/projects/01-thunder-warrior.json` through `08-moon-is-cheese.json` → `mediaSlots`
  - `content/en/art.json` → `collections[*].assetSlots`

### §13 #7 — Exact Game Mechanics & Rules for Personal / Jam Toys
- **Gap:**
  - `Teli x Pot`: exact projectile property mutation rules by player and level (`03-teli-x-pot.json` → `toy.unconfirmedRules`, `modules.systems[0].details`).
  - `Root In Love`: exact water drain, nutrient refill, and level-up numbers (`04-root-in-love.json` → `modules.systems[0].details`, `modules.numbers`).
  - `Bone Voyage`: real modifiable body parts, abilities, and boss encounter details (`05-bone-voyage.json` → `toy.unconfirmedRules`, `modules.systems[*].details`).
  - `Moon is Cheese` & `Top of Tetris`: exact level/system details (`07-top-of-tetris.json`, `08-moon-is-cheese.json`).

### §13 #8 — *Press Start to Play* Real Comedic Twist
- **Gap:** Confirm the exact opening quote and comedic twist in *Press Start to Play* so the portfolio's title-screen homage is faithful.
- **File:** `content/en/projects/06-press-start-to-play.json` → `toy.unconfirmedRules`, `modules.systems[0].details`

### §13 #9 — *Soccer Super Strike* vs *Soccer Super Striker* Spelling
- **Gap:** Old site heading reads `Soccer Super Strike`, while URL and body read `Soccer Super Striker`. Confirm the official title.
- **File:** `content/en/projects/02-soccer-super-striker.json` → `titleNote`

### §13 #10 — Honest Link Action Labels (`Play` / `Watch` / `Read`)
- **Gap:** Old site labeled Behance case studies as `Play`. Confirm whether each external link should be labeled `Read`, `Watch`, or `Play` (and supply playable itch.io/store links if available).
- **Files:** `content/en/projects/01-thunder-warrior.json`, `02-soccer-super-striker.json`, `03-teli-x-pot.json`, `05-bone-voyage.json`, `06-press-start-to-play.json`, `07-top-of-tetris.json`, `08-moon-is-cheese.json` → `modules.snapshot.links[*].actionType`, `modules.creditsAndLinks.links[*].actionType`

### §13 #11 — Real `Design note` Sentence per Project Toy
- **Gap:** Each of the 8 project toys includes a `Design note` hotspot requiring one real, first-person sentence from Karthic.
- **Files:** `content/en/projects/01-thunder-warrior.json` through `08-moon-is-cheese.json` → `toy.designNote`

### §13 #12 — *Top of Tetris* (`sangeeth.itch.io/byog-2025`) Credit & Role
- **Gap:** Confirm teammate credit for `sangeeth.itch.io/byog-2025` and Karthic's exact role and ownership on *Top of Tetris*.
- **File:** `content/en/projects/07-top-of-tetris.json` → `modules.snapshot.role`, `modules.creditsAndLinks.credits`

### §13 #13 — Player Profile (`/playing`) Real Data
- **Gap:** Provide real Now Playing (<=3), Hall of Fame (top 10), genre radar, Design lessons I stole, preferred controller, and gaming timeline. Production ships an honest empty state (`playing.json`), while `playing.dev.json` is strictly `DEV ONLY`.
- **Files:** `content/en/playing.json`, `content/en/playing.dev.json`

### §13 #14 — Owner Approval of Draft Voice, Positioning, & Achievements
- **Gap:** Review and approve draft positioning tagline, all UI microcopy (boot, title, overworld hint, pause menu, contact countdown, 404, footer, playtest report archetypes), and the 20 draft achievements (13 visible, 7 hidden).
- **Files:**
  - `content/en/profile.json` → `taglines.draftApprovalStatus`
  - `content/en/copy.json` → `draftApprovalStatus`
  - `content/en/achievements.json` → `approvalStatus`, `items[*].draftVoiceApproval`

### §13 #15 — Systems Lab Two-Line Captions
- **Gap:** Write a two-line `shippedWorkCaption` for each of the 5 Systems Lab instruments (`rubber-band-racer`, `economy-faucet-sink`, `difficulty-vs-skill`, `spline-track-builder`, `formation-intent-sandbox`) linking the illustrative toy to Karthic's shipped work.
- **File:** `content/en/lab.json` → `instruments[*].shippedWorkCaption`

### §13 #16 — Art Gallery Source Files (3D Models & Stop Motion)
- **Gap:** Supply self-hosted `.glb` exports and poster renders from Behance `157767925` (3D Models) and video/frame sequence + title/frame rate from Behance `157743783` (Stop Motion).
- **File:** `content/en/art.json` → `collections[*].assetSlots`
