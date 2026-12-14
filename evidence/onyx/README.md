# Onyx (onyx-1) deployment evidence — 2026-12-14
Deployer `g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er` (faucet-funded 300 GNOT, account 10078). Each tx went through `signer/policy.ts` via `scripts/onyx-tx.mjs` (chain pinned, owner-namespace allowlist, dry-run first, signed==authorized check, budget ledger in `ledger.json`).
Receipts: `receipts/deploy-*.receipt.txt`. Source on chain (qfile) SHA-256 equals the bundle from `scripts/prepare-deployment.mjs` for all three packages. GPAS (https://gpas.onyx.testnets.gno.land/) listed each path as `passed` at 2026-12-14T20:53Z.
Cost: 2,000,000 ugnot gas fee per deploy; balance moved 300,000,000 -> 294,000,000; no separate storage charge was observed.
Verify: `node scripts/verify-onyx.mjs`. Evidence class: public network (onyx-1).
