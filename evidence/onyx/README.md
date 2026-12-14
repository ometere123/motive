# Onyx (onyx-1) deployment evidence — 2026-12-14
Deployer `g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er` (faucet-funded 300 GNOT, account 10078). Each tx went through `signer/policy.ts` via `scripts/onyx-tx.mjs` (chain pinned, owner-namespace allowlist, dry-run first, signed==authorized check, budget ledger in `ledger.json`).
Receipts: `receipts/deploy-*.receipt.txt`. Source on chain (qfile) SHA-256 equals the bundle from `scripts/prepare-deployment.mjs` for all three packages. GPAS (https://gpas.onyx.testnets.gno.land/) listed each path as `passed` at 2026-12-14T20:53Z.
Cost: 2,000,000 ugnot gas fee per deploy; balance moved 300,000,000 -> 294,000,000; no separate storage charge was observed.
Verify: `node scripts/verify-onyx.mjs`. Evidence class: public network (onyx-1).
Reconciliation: balance delta of 3,261,200 ugnot not visible in per-tx receipts (storage deposits settled after the 6s read) is recorded in ledger.json. Total debit so far = funded 300,000,000 - current balance.

## Public rollback + corrected success (onyx-1)
- `receipts/rollback-failing`: tx [registry.Publish(recipe rollback-probe v1), outcomes.AssertDeadline(height 1)]. Deliver result `msg:0,success:true ... msg:1,success:false` "deadline expired"; included in block 1862982, fee 500,000 ugnot, sequence 3.
- `receipts/rollback-corrected`: same Publish plus AssertDeadline(999999999) committed (sequence 4). It could only succeed as version 1 because the failed attempt's Publish was reverted (registry enforces version = latest+1).
- Read-back: `registry.Get(owner,"recipe","rollback-probe",1)` returns the single entry; registry Render shows `Entries: 1`.
