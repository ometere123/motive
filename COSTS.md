# Costs, budgets and free-tier design (F10, S05)

## Measured on Onyx (testnet, ugnot; 1 GNOT = 1,000,000 ugnot)
Source: `evidence/onyx/ledger.json` (reconciled to the chain balance: 23,686,300 ugnot debited of the 28,772,200 ceiling), receipts in `evidence/onyx/receipts/`.

| Operation | Debit | Gas used |
|---|---|---|
| Deploy package (each of 3: outcomes, dokimi guard, registry) | 2,000,000 (fee + storage) | 4.0M–8.3M |
| Registry publish + guard (committed) | 680,300 | 4.1M |
| Registry recipe publish (committed, 2026-12-15) | 708,400 | see receipt |
| Registry fork (committed, 2026-12-15) | 709,000 | see receipt |
| Deprecate by the publisher (paid by the demo publisher, not the release wallet) | 0 from release wallet | 2.42M |
| Failed guarded transaction (fee only, state reverted) | 500,000 | 4.1M–27.9M |
| Native payment + guards (committed) | 900,000–2,500,000 (includes the 2,000,000 sent in one case) | 6.6M–21.6M |
| Dokimi + WUGNOT composition (committed) | 1,927,400 | 27.9M |
| Adena-signed wrap + send (isolated wallet, fee set by the wallet) | ≈ 34,040 fee + 1,000 deposit + storage | ≈ 34M limit |

Observations: a failed guarded transaction still costs its fee (that is the price of the all-or-nothing guarantee). Fees are chosen by the signer; the release policy caps fee per transaction and total spend, and the wallet path lets the wallet lower the fee (MOTIVE accepts a fee at or below the reviewed maximum).

## Mainnet (not executed)
No mainnet transaction was made. Mainnet costs are **estimates only**: gas used is a property of the code and should match Onyx; the fee level and storage deposit price on `gnoland-1` were not measured. Proposed caps for a future owner decision (not approved): 3 package deployments ≤ 2,000,000 ugnot each, one smoke transaction ≤ 1,000,000 ugnot, total ≤ 10 GNOT. Owner approval of mainnet caps is outstanding, so F10 stays PARTIAL.

## Free-tier design (S05)
Recurring cost is zero: static frontend (Vercel Hobby or Netlify free; both configs in repo), public RPC reads without API keys, npm and GitHub free tiers, GitHub Actions standard runners. No server, database, indexer, paid RPC or token purchase. The only spend is testnet GNOT from the single funded wallet, bounded by `deployment/allowlist.json` and the policy engine (`signer/policy.ts`). The user's wallet pays its own fees.

## Additions 2026-12-15
Release wallet balance unchanged at 276,313,700 ugnot (spent 23,686,300; 5,085,900 remaining). Two CLI recipe executions, the four-transaction equivalent comparison, the registry deprecation and a CLI check were paid by the independent demo publisher from funding already counted in the ledger (balance 2.66 → 1.74 GNOT).
