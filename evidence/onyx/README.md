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

## Protected native payment and independent publisher (onyx-1)
- Demo account `g15wf2d4qru6t6zu67ffs3f23dq809vw29s780dr` (key `motive-demo-publisher`, encrypted backup in the same R2 bucket). Isolated; holds only the 2,000,000 ugnot funding.
- `receipts/payment-failing`: [MsgSend 2,000,000 -> demo, outcomes.AssertNativeAtLeast(demo, 9,000,000)] failed in block 1863009; demo balance stayed 0 (send reverted).
- `receipts/payment-corrected`: same send with minimum 2,000,000 committed; demo balance is exactly 2,000,000 (not 4,000,000), proving the failed send was rolled back.
- Independent publication: the demo key itself called `registry.Publish(app, wugnot-wrap-review, 1, digest, manifest)` at block 1863023 (tx MnpO32BH3tZP98/OzeZCre2IVsvH5DbrPdUEajEkTqk=) with `examples/apps/wugnot-wrap-review.onyx.json` (CLI-validated). No MOTIVE frontend redeploy was involved. Limitation: the host UI loading this entry live from the registry is not yet demonstrated.

## Dokimi + WUGNOT composition, multi-recipient payment (onyx-1)
- `receipts/dokimi-wugnot-failing`: 7 messages [AssertDeadline, dokimioutcomes.AssertCount, AssertWugnotExact(0), **Dokimi.Register** (independent app), **WUGNOT.Deposit 100,000 ugnot** (independent app), dokimioutcomes.AssertPlan, AssertWugnotExact(wrong final)]. Msgs 0-5 succeeded in the VM, the final guard panicked ("wugnot balance mismatch"), block 1863170, so both independent-app mutations were reverted.
- `receipts/dokimi-wugnot-corrected`: same plan with the correct final amount committed. Read-back: `Dokimi.Count()` = 3 (one new experiment, owner = deployer) and `WUGNOT.BalanceOf(deployer)` = 100000 (one deposit, not two).
- `receipts/multipay-failing` / `multipay-corrected`: two native sends (150,000 and 250,000 ugnot) to two isolated demo accounts guarded by exact before/after balances; the failing run (final guard off by 1) left both balances unchanged, the corrected run committed.
- Signer policy now permits attached funds only for an allowlisted call with a maximum, preceded by a deadline guard and a WUGNOT baseline guard, followed by a final guard, one funded call per tx (`signer/policy.ts`, 20 tests).
- GnoSwap: not offered. No verified liquidity, quote or allowance route on Onyx (INTEGRATIONS.md); it is not allowlisted.
- Spend reconciliation: ledger entries sum to 23,686,300 ugnot (incl. 1,700,000 for the isolated Adena test wallet and 1,100,000 for the E24 sequential baseline). Remaining under the 28,772,200 ceiling: 5,085,900 ugnot. Demo-account funding is counted once at send time.

## Update 2026-12-15
Additional Onyx evidence: registry recipe publish, fork, deprecate; Adena run (block 1865115); CLI runs (`evidence/cli`, heights 1880565, 1880576); equivalent atomic vs sequential comparison (heights 1880617–1880620). All appear on the Proof page (23 items). Release-wallet spend unchanged (see ledger.json / canonical.json).
