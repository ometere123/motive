# Judge verification (Onyx testnet, onyx-1)

**Live app:** https://motive-hackathon.vercel.app · repo https://github.com/ometere123/motive
Deployer: `g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er`. Evidence class for everything below: **public network (onyx-1)** unless stated. Mainnet: not deployed, not claimed.

| Claim | Reproduce (read-only) | Expected |
|---|---|---|
| 3 packages deployed, source matches the repo | `node scripts/verify-onyx.mjs` | three `MATCH` lines |
| GPAS passed | open https://gpas.onyx.testnets.gno.land/ and look up the three paths in `deployment/canonical.json` | `passed` |
| Rollback of earlier mutations, then corrected success | read `evidence/onyx/README.md` and receipts; the failing txs show `msg:N,success:false` after earlier `success:true` | state unchanged after failure |
| Independent publisher without host redeploy | `node scripts/e2e-registry-live.mjs` (after `npm run build` and `npx vite preview --port 4173`; set `CHROMIUM` to a Chromium binary) | app listed from registry, opened, read |
| Dokimi + WUGNOT composition | README in evidence/onyx; query `Dokimi.Count()` and `WUGNOT.BalanceOf(deployer)` | 3 and 100000 |
| Full local suite | `npm run verify` | PASS |
| Demo video / UI evidence | `evidence/video/motive-walkthrough.webm`, `evidence/ui/*.png`, `evidence/fresh/e2e-ui-2026-12-14.log` (237 checks, 9 viewports) | present |

Spend: see `deployment/canonical.json` budgetUgnot and `evidence/onyx/ledger.json` (reconciled to the chain). Not done / not claimed: GnoSwap swaps (no verified liquidity route), mainnet, DoraHacks submission, production Vercel URL (deploys held until 2026-12-15 00:00 UTC).

Packages: `@motive-gno/schema|sdk|cli|create-app@0.2.0` on npm (clean-install evidence: `evidence/fresh/npm-registry-clean-install-0.2.0.log`). Independent check: `npm i @motive-gno/cli@0.2.0 && npx motive registry --file deployment/canonical.json` lists the independently published app. In the app, open **Proof** to re-verify all 11 Onyx transactions against the node.

## Demo and screenshots
- Captioned walkthrough (112 s, live Onyx data, latest build): `demo/motive-walkthrough.webm` (regenerate: `node scripts/record-walkthrough.mjs`).
- Screens at 1440 and 390 px: `evidence/screens/`; home in both themes at 390/820/1440: `evidence/screenshots/`.
- Design rationale: `DESIGN_REVIEW.md`. The Vercel deployment at the URL above was built from commit `6def129` (previous visual design); the redesigned UI is on `main` and ships on the next Vercel deploy.
