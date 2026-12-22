# Project context

Python fetches public FDIC responses. DuckDB validates and aggregates them offline. The React app loads a static casebook, with formulas shared by the UI and CSV. The app contains no keys, analytics trackers or account integrations. Only dist/ belongs on a static host.

- fetch.py and prepare.py control source scope and vintage. audit.py reproduces quality counts.
- src/model.ts contains the data contract and pure calculations. src/Trend.tsx exposes a table alternative. src/export.ts exports unrounded evidence. src/main.tsx controls selections and URL state.
- Keep the case series ordered and complete. Revalidate the source index in the CSV, footer date, case selection, fixtures, memo and all counts before a release update. Rebuild in a separate branch with the old manifest retained for comparison. Changes to source bytes require review even if only ordering changed.
- The repository has no deployment dependency. A future owner-authorized release should target only yashkotla14/bank-margin-funding-lab and a verified free Hobby project. Check the public site signed out before sharing.

## Resume

Analyzed 146,968 FDIC bank-quarter records across 31 quarters using Python and DuckDB, reconciling Q1 2026 industry net interest margin to 3.31%.

Built a React treasury dashboard explaining a $27M quarterly increase in Regions Bank net interest income and testing rate and deposit-mix assumptions across 90 selectable bank-quarter views.
