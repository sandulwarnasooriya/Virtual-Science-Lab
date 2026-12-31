# 🚀 Run it on your PC — quick start

Two ways in: **A) grab the snapshot** (no pipeline needed) or **B) clone the whole repo**.
Then **C) run the app** — that's the only step you actually need for the lab itself.

---

## A. Fastest path (just the app)

1. Download the latest snapshot tarball (≈ 22 MB):

   **https://filebin.net/sl-vsl-20261214-072758/sl-virtual-science-lab_FINAL-with-report_20261214-072758.tar.gz**

   *Note: filebin links expire a few days after upload. If it's dead, use the newest
   line in `backups/backup-log.tsv`, or grab it from the gofile link below.*

   Latest line is always in `backups/backup-log.tsv`; the backup script also
   pushed to **gofile** when filebin was unavailable during the build.

2. Extract it:

   ```bash
   tar -xzf sl-virtual-science-lab_*.tar.gz
   cd sl-virtual-science-lab
   ```

   The tarball already contains the built dataset at `web-lab/src/data/experiments_master.json`
   (a copy of `shared-data/`), so you can run the app straight away.

---

## B. Requirements

| Tool | Version | Notes |
|---|---|---|
| **Node.js** | 20 LTS or newer (tested 20.20) | https://nodejs.org |
| **npm** | 10+ | ships with Node |
| **Modern browser** | Chrome / Edge / Firefox (WebGL2) | Safari 16+ works too |

Python is **only** needed if you want to re-run the PDF extraction pipeline
(`data-pipeline/`). The web app itself is pure Node + a static bundle.

---

## C. Run the lab

```bash
cd web-lab
npm install          # one time, ~250 packages

npm run dev          # → http://localhost:5173
```

Open **http://localhost:5173** — the room loads, the experiment library is on the
left, the theory card, guided procedure and data logger are on the right.

**This is the normal way to use it.** Hot reload, full quality (shadows, bloom).

### Production build (optional)

```bash
npm run build        # typecheck + vite build → dist/
npm run preview      # → http://localhost:4173
```

`preview` serves the optimised static build from localhost only.

### Open it from another device on your LAN (phone / tablet)

```bash
npx vite --host 0.0.0.0 --port 5173
# then browse http://<your-pc-lan-ip>:5173
```

---

## D. Using the lab in 30 seconds

1. **Pick an experiment** — search “friction”, filter by Grade 10/11 or by domain.
2. **Drag the slider** — the 3D apparatus and meters update live.
3. **Record Reading** — do this 3+ times at different values (the badge needs 3).
4. **Watch the graph** — teal = theory curve, amber dots = your measurements.
5. **Green badge appears** — “HYPOTHESIS PROVEN / පරීක්ෂණය සත්‍යාපනය කරන ලදී”
   once your slope matches theory within 12%.
6. **සිංහල** button (top right) flips every label, instruction and verdict.
7. **Lab report** button opens the printable write-up (Print / save as PDF).

Camera: top-bar buttons for Bench / Close-up / Top / Side views; drag the canvas
to orbit, scroll to zoom.

---

## E. Running the automated vision QA (optional)

The Playwright suite drives headless Chromium with software WebGL (SwiftShader).
It needs the **preview** server on port 4173 (the config starts it for you).

```bash
cd web-lab
npx playwright install chromium     # one-time download (~170 MB)
npx playwright test                 # 9 tests, ~9 min under SwiftShader
```

- Screenshots land in `../e2e-vision-tests/screenshots/`
- Results in `../e2e-vision-tests/qa-report.json`

> **Expect it to be slow.** SwiftShader renders at ~2 fps; each test waits on real
> frames. On a machine with a GPU you can drop `--use-angle=swiftshader` from
> `playwright.config.ts` and use `--use-gl=angle` alone (or a headed run) — it
> then finishes in well under a minute.

> **Linux only:** if Playwright complains about missing system libraries, use
> `sudo npx playwright install --with-deps chromium`. On Windows/macOS it just works.

---

## F. Re-running the PDF extraction pipeline (optional, needs Python)

Only if you want to regenerate `shared-data/experiments_master.json` from the books:

```bash
cd data-pipeline
python3 -m pip install pymupdf sinhalanorm sinhala-legacy-fonts
python3 download_books.py          # re-downloads the 8 PDFs into raw_pdfs/
python3 extract_experiments.py     # → extracted_raw/
python3 enrich_curriculum.py       # → shared-data/experiments_master.json
python3 validate_schema.py         # prints SCHEMA VALID
cd ../web-lab && npm run sync-data # copies the JSON into src/data/
```

The 8 source PDFs are not in the tarball (they're ~110 MB) — `download_books.py`
fetches them from the official Educational Publications Department site, or copy
your own `raw_pdfs/` folder in.

---

## G. Troubleshooting

| Symptom | Fix |
|---|---|
| `npm install` fails on Node 18 | upgrade to Node 20 LTS (`node -v` to check) |
| Blank canvas / “WebGL not supported” | enable hardware acceleration in the browser; update GPU drivers; try Chrome |
| `EADDRINUSE :5173` | another process holds the port — `npx vite --port 5174` |
| Scene looks dark | it renders at 2 fps under software WebGL; on a real GPU it is brighter. Zoom out with the scroll wheel |
| Playwright tests time out | the preview server must be up: `npm run preview` in another terminal, then `npx playwright test` |
| filebin link expired | check `backups/backup-log.tsv` for the latest URL (each line is timestamped) |
| `npm run sync-data` errors | run it from `web-lab/`; it reads `../shared-data/experiments_master.json` |

---

## H. Project map (what runs when)

```
shared-data/experiments_master.json ──(npm run predev/prebuild → sync-data)──▶ web-lab/src/data/
                                                             │
                                                             ▼
                                                       the React app
                                                             │
                                   ┌─────────────────────────┴────────────────────────┐
                                   ▼                                                  ▼
                          runModel(solver, x, controls)                    evaluateProof(...)
                          live meters + 3-D apparatus                      graph + badge + % error
```

* `web-lab/` — the app (Vite + React + three.js/R3F). **Run this.**
* `shared-data/` — the 124-experiment dataset (single source of truth).
* `data-pipeline/` — Python extraction from the 8 official PDFs (optional).
* `e2e-vision-tests/` — Playwright suite + screenshots (optional).
* `backups/` — snapshots pushed off-sandbox (locally retained too).
