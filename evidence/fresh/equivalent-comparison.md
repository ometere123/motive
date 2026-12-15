# E24 — equivalent-operation comparison on Onyx (2026-12-15)

The earlier baseline (`baseline-comparison.md`) used a send and an assertion that were not the same operations as the atomic runs. This run uses **identical operations**:
deposit 1,000 ugnot into WUGNOT, send 1,000 ugnot to `g1ydyd7y…dd4d`, then assert a recipient balance that is **1 ugnot too high** (the deliberate failure).
All four transactions were signed by the independent demo publisher `g15wf2d4…780dr` (fee paid by that account, not the release wallet). Each uses fee 100,000 ugnot; the failing one still pays it.

| Run | Transactions | Result | Gas used | State left behind |
|---|---|---|---|---|
| Atomic: deadline, pre-guards, deposit, send, wrong final guard, in ONE tx | 1 (height 1880617) | failure, msg 5 `native balance mismatch` | 26,054,219 | deposit and send **reverted**: recipient balance and WUGNOT balance unchanged |
| Sequential 1/3 deposit | height 1880618 | success | 10,072,335 | +1,000 WUGNOT stays |
| Sequential 2/3 send | height 1880619 | success | 932,995 | +1,000 ugnot to the recipient stays |
| Sequential 3/3 the same wrong assertion | height 1880620 | failure, `native balance mismatch` | 6,345,427 | nothing reverted: deposit and send remain committed |

Observed afterwards (public node): recipient native balance 356,200 and publisher WUGNOT 6,600 — each exactly **+1,000** relative to before the sequential run, i.e. the atomic run left no trace and the sequential run left both effects.

Honest limitations
- Single run per arm; gas figures are not a benchmark. The atomic arm used **more** gas (it executed every message and the guards before failing); fees are the fixed 100,000 ugnot per transaction, so the atomic arm cost 100,000 ugnot and the sequential arm 300,000 ugnot.
- The wrong assertion was injected by hand into an otherwise MOTIVE-reviewed plan to force the failure; this is a demonstration of revert semantics, not a statistical result.
- Reversal here is transaction atomicity, not undoing a committed transaction.
- Verifiable on the Proof page (items `eq-atomic-failing`, `eq-seq-1-deposit`, `eq-seq-2-send`, `eq-seq-3-assert`).
