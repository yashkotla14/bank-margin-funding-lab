# Bank Margin & Funding Lab

**Regions Bank earned $27M more net interest income in Q3 2026.** Follow the change from quarterly filings to deposit pricing sensitivity in an independent treasury case study.

The national analysis uses 31 quarterly FDIC snapshots with 146,968 insured-bank observations. The dashboard offers 90 cases across 3 example banks and 30 selectable quarters. Q1 2019 supplies the prior-quarter baseline. Funding burden means annualized interest expense divided by average earning assets.
[Executive memo](MEMO.md) · [Methods](METHODS.md) · [Review log](REVIEW.md) · [Mobile view](docs/mobile.png) · [Product requirements](PRD.md) · [Project context](PROJECT_CONTEXT.md)

![Production treasury brief with the quarterly bridge and hypothetical pricing check](docs/desktop.png)

## Run locally

Use Node 24 and npm. No database or credentials are needed to serve the included static snapshot.

```sh
npm ci
npm test
npm run build
npm run preview -- --port 4187
```

Open http://localhost:4187/ or the [flagged example](http://localhost:4187/?bank=6672&quarter=20190630&shock=50&mix=4#bridge). Choose an insured bank and a quarter. Expand the evidence tables, use arrow keys on sliders and download the CSV. The earliest selectable quarter uses Q1 2019 as its baseline.

## Reproduce the data

Use Python 3.12 and curl. Keep the preview running for browser checks. From another terminal in this directory run the following commands.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python tests/data.py
mkdir -p cache
python -m playwright install chromium --only-shell
python tests/browser.py
```

Set CHROMIUM to an existing Chromium executable instead of installing a browser if available. The test writes images under cache/. The included public/brief.json is sufficient for all of the above.

For exact offline replication, restore the separate public FDIC snapshot under cache/insured/ with one file per YYYYMMDD. Otherwise run python fetch.py to retrieve missing responses. BankFind can revise prior filings. The audit rejects changed checksums to prevent silent updates. Never overwrite a pinned vintage without a fresh review.

```sh
python audit.py
python prepare.py
python tests/data.py
git diff --exit-code -- public
```

The release ZIP includes a Git bundle, source tree, static dist/ and separate snapshot. From the extracted root, run `git clone bank.bundle restored` and `cp -R cache restored/` for a working history with original inputs. To view the prebuilt app directly run `python3 -m http.server 4187 --directory dist`. Serve only dist/ on a static host.
