# Continuation (state as of 2026-12-15)

- Canonical deployer `g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er`; three Onyx packages active, GPAS passed. Budget: 23,686,300 ugnot spent of the 28,772,200 ceiling; **5,085,900 ugnot remaining** (chain balance 276,313,700 re-verified). Demo-account fees come from already-counted funding.
- Packages `@motive-gno/{schema,sdk,cli,create-app}@0.4.0` on npm. Production: https://motive-hackathon.vercel.app (see `submission/RELEASE.md` for commit and deployment ID).
- Open items: DoraHacks submission (owner), mainnet phase R02–R05 (needs explicit owner consent and funding decision), 8 PARTIAL rows in PROGRESS.md (F10, D03, D20, E02, E16, U08, S03, R08), stretch coverage targets (see `submission/LIMITATIONS.md`).
- Reproduce: `npm ci && npm run verify`; browser suites `scripts/e2e-*.mjs` (CHROMIUM + BASE env); CLI flow in `submission/JUDGE-GUIDE.md`.
- Earlier status statements in historical evidence files are superseded by `PROGRESS.md` and `submission/`.
