# 🧪 Sri Lankan G.C.E. O/L Virtual Science Lab

A bilingual (සිංහල / English) 3D virtual laboratory built directly from the
official National Curriculum textbooks of Grades 10–11, Science (Parts I & II),
published by the Educational Publications Department of Sri Lanka.

Every activity in the corpus is executable: select an experiment from the
library and the room re-arranges itself with the correct apparatus, live
solvers, a theory card, a guided procedure, a data logger with a live graph,
and an automatic **“HYPOTHESIS PROVEN / පරීක්ෂණය සත්‍යාපනය කරන ලදී”** verdict.

---

## 1. What is in this repository

```
sl-virtual-science-lab/
├── data-pipeline/                 # Phase 1–2 : acquisition + extraction
│   ├── raw_pdfs/                  # 8 official textbook PDFs + manifest.json
│   ├── page_renders/              # page render samples + 16 verification PNGs
│   ├── extracted_raw/             # text dumps, extraction report, vision QA log
│   ├── download_books.py          # catalogue-resolved downloader (idempotent)
│   ├── extract_experiments.py     # layout-aware activity detector
│   ├── enrich_curriculum.py       # writes the master dataset
│   └── validate_schema.py         # strict completeness validator
├── shared-data/
│   └── experiments_master.json    # 124 experiments, strict bilingual schema
├── web-lab/                       # Phase 3–5 : the application
│   ├── src/
│   │   ├── components/
│   │   │   ├── apparatus/         # 29 procedural instruments, glassware, burner,
│   │   │   │                     #   microscope (PiP slide viewport), 6 domain
│   │   │   │                     #   scene builders + router
│   │   │   ├── simulation-engines/# ~45 solvers, proof validator, optics maths
│   │   │   ├── lab-environment/   # room, lights, camera rig, canvas
│   │   │   └── ui/                # sidebar, theory, procedure, telemetry, report
│   │   ├── store/labStore.ts      # zustand state (language, mode, readings…)
│   │   ├── i18n/strings.ts        # bilingual UI strings
│   │   └── data/                  # synced copy of the master dataset
│   ├── playwright.config.ts       # SwiftShader headless configuration
│   └── scripts/sync-data.mjs      # shared-data → web-lab/src/data
├── e2e-vision-tests/
│   ├── run_vision_qa.spec.ts      # 9-stage automated vision QA suite
│   ├── screenshots/               # evidence produced by the suite
│   └── qa-report.json             # machine-readable result
├── backups/                       # timestamped tarballs + upload log
├── scripts/backup-to-filebin.sh   # source snapshot → filebin → gofile fallback
└── README.md                      # this file
```

---

## 2. Setup

```bash
# prerequisites: Node ≥ 20, Python ≥ 3.11, npm

# 1. Web application
cd web-lab
npm install
npm run dev            # http://localhost:5173

# 2. Production build
npm run build          # typecheck + vite build → dist/
npm run preview        # http://localhost:4173

# 3. Dataset regeneration (only if re-extracting from the PDFs)
cd ../data-pipeline
python3 download_books.py        # 8 books → raw_pdfs/  (already committed)
python3 extract_experiments.py   # → extracted_raw/
python3 enrich_curriculum.py     # → shared-data/experiments_master.json
python3 validate_schema.py       # exits 0 on success

# 4. Headless vision QA (requires the preview server on :4173)
cd ../web-lab
npx playwright install chromium  # without --with-deps (no root in sandbox)
npx playwright test              # 9 tests, ~9 min on SwiftShader
```

The QA suite expects `npm run preview` to be running on port **4173**;
`playwright.config.ts` starts it automatically when it is not.

---

## 3. Phase 1 — Textbook acquisition ✅

Eight official National Curriculum books were downloaded from the Educational
Publications Department catalogue (`edupub.gov.lk`), not guessed URLs — the
downloader performs the `SelectSyllabuss → SelectChapter → Book` POST chain and
records the resolved `bookId` for each volume.

| File | Size | Pages | Chapters |
|---|---|---|---|
| `G10_Science_Part1_EN.pdf` | 15.59 MB | 224 | 1–12 |
| `G10_Science_Part2_EN.pdf` | 11.50 MB | 202 | 13–20 |
| `G11_Science_Part1_EN.pdf` | 8.61 MB | 220 | 1–8 |
| `G11_Science_Part2_EN.pdf` | 4.64 MB | 224 | 9–15 |
| `G10_Science_Part1_SI.pdf` | 27.11 MB | 220 | 1–12 |
| `G10_Science_Part2_SI.pdf` | 28.66 MB | 204 | 13–20 |
| `G11_Science_Part1_SI.pdf` | 10.69 MB | 223 | 1–11 |
| `G11_Science_Part2_SI.pdf` | 4.66 MB | 228 | 9–15 |

Validation: `%PDF` magic, size > 2 MB, per-file SHA-256 in
`data-pipeline/raw_pdfs/manifest.json`, chapter counts 20 (Grade 10) and
15 (Grade 11). **8/8 PASS.**

---

## 4. Phase 2 — Extraction & bilingual alignment ✅

* Every `Activity / Experiment / Practical / Demonstration` heading was located,
  including the Sinhala markers **ක්‍රියාකාරකම** and **පරීක්ෂණය**.
* Legacy Sinhala text was converted with `sinhalanorm` (FM-Abhaya / DL-Manel
  encodings), which the project verified against rendered page images — raw
  text-layer extraction alone produces mojibake for these fonts.
* Page-level vision verification of the Sinhala extraction is logged in
  `data-pipeline/extracted_raw/vision_extraction_qa.json` (2 rendered pages
  inspected: onion-epidermis microscopy and the 5.3 convex-mirror activity,
  both PASS, no tofu).
* **124 experiments** were extracted and aligned across both languages.

### Master dataset

`shared-data/experiments_master.json` — validated by
`data-pipeline/validate_schema.py` (**exit 0, “SCHEMA VALID”**):

| Metric | Value |
|---|---|
| Experiments | **124** |
| Depth tier — FULL (full solver + apparatus) | 51 |
| Depth tier — MEDIUM | 58 |
| Depth tier — GUIDE (observation-only) | 15 |
| Page provenance present | **124 / 124 (100 %)** |
| Bilingual strings (EN + SI) | 124 / 124 |

Domains (exact schema keys):

| Domain | Count |
|---|---|
| `PHYSICS_MECHANICS` | 26 |
| `CHEMISTRY_REACTION` | 25 |
| `BIOLOGY_PHYSIOLOGY` | 23 |
| `PHYSICS_ELECTRICITY` | 19 |
| `BIOLOGY_MICROSCOPY` | 11 |
| `PHYSICS_THERMAL` | 8 |
| `PHYSICS_OPTICS` | 7 |
| `CHEMISTRY_ELECTRO` | 4 |
| `CHEMISTRY_TITRATION` | 1 |

Chapters 2, 4 and 7 of Grade 10 and chapter 10 of Grade 11 legitimately contain
no numbered activities; the validator records this in
`metadata.chapters_without_numbered_activities` instead of inventing records.

---

## 5. Phase 3–5 — The 3D laboratory ✅

**Stack** — Vite 5 · React 18 · TypeScript 5.6 · @react-three/fiber 8 ·
three 0.169 · @react-three/drei 9 · @react-three/postprocessing 2 ·
@react-three/rapier 1.5 · zustand 4 · recharts 2 · katex 0.16 ·
tailwindcss 3 · lucide-react.

### Requirements complied with

| Requirement | Implementation |
|---|---|
| `preserveDrawingBuffer: true` | `src/components/lab-environment/LabCanvas.tsx` → `gl={{ preserveDrawingBuffer: true, … }}` |
| Procedural apparatus, no external assets | 29 instruments + glassware + burner + microscope, all geometry/material-generated; textures drawn to `<canvas>` at runtime |
| Liquid shaders | level/colour/turbidity animate toward targets; boiling bubble plume; precipitate settle |
| Optics | `RayLines` with additive glow, Snell solver, TIR detection, prism spectrum, catenary |
| Electricity | nodal circuit rig, DC supply, rheostat, nichrome wire heat glow, ammeter/voltmeter needles |
| Microscope | animated objective turret + **PiP slide viewport** drawing procedural onion / cheek / stem / leaf / pond slides |
| Physics | Rapier rigid-body rigs *plus* analytical solvers |
| Five domain solvers | mechanics, optics, electricity, kinetics/stoichiometry/pH/ΔH, biology (photosynthesis 1/d², potometer, enzymes, food tests) |
| Bilingual UI | English ⇄ සිංහල toggle, Noto Sans Sinhala (variable, self-hosted), every label, instruction and verdict translated |
| Guided + Sandbox modes | `mode-guided` / `mode-sandbox` in the top bar |
| Record Reading + live graph + theory curve | Data Logger panel; measured scatter + theoretical line + least-squares fit |
| Slope, % error, proof badge | proof engine reports gradient, theoretical value, % error, R², and renders the green **HYPOTHESIS PROVEN / පරීක්ෂණය සත්‍යාපනය කරන ලදී** badge |
| Lab report | printable report modal (title, law, formula, procedure, readings, verdict) |

### Proof engine

`evaluateProof()` derives its criterion from each experiment's own bilingual
`proof_condition` text, so the validator can never contradict the curriculum
statement it tests:

* “straight line”, “directly proportional”, “gradient” → **slope test**
  (|Δslope| ≤ 12 % and R² ≥ 0.85)
* “inversely proportional”, “independent of” → **level test**
* “curve”, “smoothly”, “approaches” → **curve-distance test** (≤ 12 % mean)
* “appears only when”, “exceeds Ksp” → **threshold test**
* Snell's law is validated in sin-space (gradient of sin i vs sin r = n)

A corpus-wide audit recorded in `e2e-vision-tests/` confirmed **43 / 43**
slope- or curve-checked solvers reach a proven verdict with a diligent reading
set; the 15 GUIDE experiments are observation-only by design.

---

## 6. Phase 6 — Automated vision QA ✅

`e2e-vision-tests/run_vision_qa.spec.ts` drives headless Chromium with
ANGLE/SwiftShader software rendering:

```
--use-gl=angle --use-angle=swiftshader --enable-webgl --ignore-gpu-blocklist
--enable-unsafe-swiftshader --disable-gpu-sandbox --no-sandbox
--disable-dev-shm-usage
```

Every `console` error, `pageerror` and failed asset request **fails the suite**.

### Result: 9 / 9 PASS (8.6 min)

| # | Test | Assertion | Evidence |
|---|---|---|---|
| 01 | boot | WebGL2 context live, canvas std-dev & non-background ratio prove a real frame, HUD panels present, bench centre pixel is the canvas (HUD does not obscure it), Sinhala fixture passes | `01_boot_default_experiment.png` |
| 02 | physics | friction scene renders, 5 readings recorded, theory + measured + fit curves plotted, **proof badge visible**, % error numeric | `02a_physics_scene.png`, `02b_readings_grid.png`, `02c_proof_badge_en.png` |
| 03 | optics | mirror/ray scene renders a live frame | `03_optics_rays.png` |
| 04 | electricity | circuit scene, live numeric readout | `04_electricity_circuit.png` |
| 05 | chemistry | warm (flame) **and** cool (liquid/glass) pixel populations present; live value finite | `05_chemistry_flame_liquid.png` |
| 06 | biology | microscope PiP canvas found, > 2 % ink coverage (slide is drawn, not blank) | `06_microscope_pip.png` |
| 07 | sinhala | title contains Sinhala code-points, webfont fixture passes, badge text contains **සත්‍යාපනය** | `07_sinhala_ui_badge.png` |
| 08 | shell | mode toggle, all four camera presets produce non-empty frames, report modal opens with full content | `08a_camera_bench.png`, `08b_report_modal.png` |
| 09 | corpus | one representative of five solver families each renders a live frame | `09_00…09_04_*.png` |

### Defects discovered by vision inspection and fixed

| Defect seen in screenshots | Root cause | Fix |
|---|---|---|
| Canvas completely black after a scene switch | a debug frame-callback registered with `useFrame(cb, 1)` took over R3F's render loop | removed; render loop restored |
| Chemistry and all glass scenes: screenshot never completes / tab dies | `transmission` on `meshPhysicalMaterial` forces an extra refraction render pass that never resolves under SwiftShader | removed from all shared glass materials; opacity + clearcoat preserve the look |
| Burner scene tab crash | additive-blended flame cones + a per-burner `pointLight` | normal blending, emissive colours, no per-burner light |
| Circuit ran off both sides of the frame; “DC supply” label clipped | apparatus group over-scaled, labels colliding | presentation group scale reduced, labels raised/spread, camera pulled back |
| Provenance pill showed blank book/page | 9 of 124 experiments have no English page number | pill falls back EN → SI → chapter title |
| Proof badge never appeared | friction model could never satisfy its own proof rule inside its declared IV range; 8 other solvers had mismatched expected values | solvers corrected, IV range extended, proof engine rewritten to be theory-driven |
| Recorded readings were all `0` | `y` was stored but never computed on record | `record()` now evaluates the solver at the current **x** and de-duplicates |
| Sidebar list bled over the filter controls | missing `min-h-0` in the flex chain | flex chain corrected |
| Room was too dark to read as a laboratory | low ambient + dark wall albedo | ambient raised, wall albedo lifted, ceiling fill light added |

### Known limitations (documented, non-blocking)

* Under software rendering the scene runs at ≈ 2–3 fps; screenshots and
  interactions are slow but correct. On real GPU hardware the same build runs
  at display rate with shadows, bloom and vignette enabled.
* Four chapters have small activity-count deltas versus the printed books
  (Grade 10 Part 2 ch. 17, Grade 10 Part 1 SI ch. 9, Grade 10 Part 2 SI
  ch. 16/20, Grade 11 Part 1 SI ch. 6) — see
  `data-pipeline/extracted_raw/extraction_report.json`.
* `filebin.net` serves `507 Insufficient Storage` intermittently; the backup
  script falls back to gofile.io and keeps a local tarball so a snapshot is
  never lost.

---

## 7. Architecture

```
                 ┌───────────────────────────────┐
                 │  data-pipeline (Python)       │
                 │  PDFs → text+fonts → detect   │
                 │  → bilingual align → validate │
                 └───────────────┬───────────────┘
                                 │ writes
                 ┌───────────────▼───────────────┐
                 │ shared-data/experiments_      │
                 │ master.json   (124 records)   │
                 └───────┬───────────────┬───────┘
       sync-data.mjs     │               │  validate_schema.py
                 ┌───────▼───────┐       │
                 │ web-lab/src/  │       │
                 │ data/*.json   │       │
                 └───────┬───────┘       │
                         │               │
   ┌─────────────────────▼──────────────────────────────┐
   │ zustand labStore  (lang · mode · activeId · x ·    │
   │ controls · readings · proven · cameraView)         │
   └───┬───────────┬──────────────┬──────────────┬──────┘
       │           │              │              │
  ┌────▼────┐ ┌────▼─────┐ ┌──────▼──────┐ ┌─────▼─────┐
  │ Sidebar │ │ TopBar   │ │ R3F Canvas  │ │ Telemetry │
  │ library │ │ modes    │ │ LabRoom     │ │ sliders   │
  │ search  │ │ cameras  │ │ DomainScene │ │ readings  │
  └─────────┘ │ language │ │  └ apparatus│ │ graph     │
              └──────────┘ │ CameraRig   │ │ proof     │
                           └──────┬──────┘ └─────┬─────┘
                                  │              │
                        ┌─────────▼──────┐ ┌─────▼──────────┐
                        │ simulation-    │ │ evaluateProof  │
                        │ engines        │ │ (theory-driven)│
                        │ runModel()     │ └────────────────┘
                        └────────────────┘
```

**Data flow for one lesson:** `activeId` selects the record → `DomainScene`
routes on `domain` → the scene builder calls `runModel(solver.id, x, controls)`
→ meters, labels and 3-D geometry read the returned value → the Data Logger
plots `x` against `y` → `evaluateProof()` compares the recorded series with the
theoretical curve and flips the badge.

---

## 8. Backups

The sandbox has dropped its workspace mount once during development, so the
repository is snapshotted to an off-sandbox host after each milestone:

```bash
./scripts/backup-to-filebin.sh <label>   # filebin.net → gofile.io → tmpfiles → litterbox
```

Snapshots are logged in `backups/backup-log.tsv`; a tarball is always kept
locally in `backups/` (the 5 most recent are retained).

---

## 9. GitHub Pages deployment

The static app is built from `web-lab/` with Vite. The workflow at
`.github/workflows/deploy-pages.yml` installs the locked dependencies, runs the
production build, and publishes `web-lab/dist/` using GitHub Actions Pages.

To deploy, push this workflow to `main`, then open **Settings → Pages → Build and
deployment → GitHub Actions** in the repository settings. A manual deployment can
also be started with **Actions → Deploy Virtual Science Lab to GitHub Pages →
Run workflow**.

The Vite configuration uses relative asset URLs, so the site works both from a
repository's `https://<owner>.github.io/<repository>/` URL and from a local
preview. To build and preview it locally:

```bash
cd web-lab
npm ci
npm run build
npm run preview
```
