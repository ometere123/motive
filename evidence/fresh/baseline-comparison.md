# E24 baseline: sequential transactions vs one guarded atomic transaction (Onyx, measured)

Same intent: send native GNOT, then require an exact balance that is wrong (a deliberately failing outcome).

| | Atomic guarded plan (`payment-failing`, block 1863009) | Sequential baseline (`baseline-sequential-send` block 1864742, then `baseline-sequential-assert` block 1864747) |
|---|---|---|
| Transactions / signatures | 1 | 2 |
| Result | failed, **send reverted** (recipient unchanged) | send **committed**, assertion failed afterwards |
| Recipient balance change | 0 | **+100,000 ugnot (250,000 → 350,000) left in place** |
| Fees debited | 500,000 ugnot | 600,000 + 500,000 = 1,100,000 ugnot |
| Gas used | 6,606,595 | 932,977 + 6,345,169 = 7,278,146 |
| Wallet approvals needed | 1 | 2 |

Measured on Onyx with the release signer; hashes are listed on the Proof screen and every figure is re-checkable there. The atomic row is an earlier public transaction of the same shape (send + failing guard), not a controlled paired run; amounts differ (2,000,000 vs 100,000 ugnot), so only the structure (reverted vs persisted, number of transactions) is compared, not value. One run each; no statistical claim.

Not measured: user-perceived time, mainnet cost, GnoSwap/DEX flows (unsupported).
