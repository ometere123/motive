# DoraHacks screening submission draft (not yet submitted)
Submission status: **not submitted**. Needs the owner's DoraHacks account session; nothing below claims qualification or funding. Update the URL fields after the production deploy.

**Project:** MOTIVE
**Tagline:** Discover Gno apps and protect outcomes across independent applications.
**Network:** Onyx testnet (`onyx-1`). Mainnet: not deployed.
**Deployer (same key reserved for mainnet):** `g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er`
**Packages:** `gno.land/r/<deployer>/motive/{outcomes,dokimioutcomes,registry}/v1` (GPAS passed; `node scripts/verify-onyx.mjs`)
**Repository:** https://github.com/ometere123/motive
**Frontend:** https://motive-hackathon.vercel.app (Vercel production deployment of commit 6def129, verified live 2026-12-15 by e2e-guest/e2e-review/e2e-manifest: evidence/fresh/*live-vercel*)
**npm:** `@motive-gno/schema|sdk|cli|create-app@0.2.0`
**Video:** `evidence/video/motive-walkthrough.webm` (draft recorded on the local build with live Onyx reads; re-record on the public URL)
**Verification:** JUDGE.md; the in-app Proof screen re-checks 11 real Onyx transactions against the node.

## What it is
A consumer app and SDK for Gno.land. It reads real realms, lists independently published mini-apps live from an on-chain registry, and composes multi-app transactions that end with on-chain outcome guards, so a failed final assertion reverts every earlier change in the same transaction. Users authorize in their own wallet (Adena adapter with strict account/network checks) or hand off an unsigned intent to another device. The release signer is separate and not reachable from the browser.

## Real public evidence (Onyx)
- Registry publish plus failing guard reverted, then corrected success.
- Native payment and two-recipient payment: failing guard reverted, corrected committed.
- Dokimi experiment registration plus WUGNOT deposit (two independent apps): final guard failed and both were reverted; corrected plan committed once (Dokimi count 3, WUGNOT 100000).
- Second account published a mini-app to the registry; the built host lists and reads it without redeploying.

## Limitations (stated plainly)
GnoSwap unsupported (no verified executable liquidity route). Adena mixed-message behavior not tested with a real wallet. Acceptance audit: 30 PASS / 52 PARTIAL / 4 NOT RUN / 1 BLOCKED / 4 mainnet-pending (PROGRESS.md). Node observations are not light-client proofs. No claim of being first or best.
