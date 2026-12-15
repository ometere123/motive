# Limitations (stated plainly)

- **Testnet only.** Nothing is deployed or spent on mainnet; mainnet requirements R02–R05 stay PENDING until the owner separately consents. No promise of qualification or funding.
- **GnoSwap is unsupported**: no verified executable liquidity route, quote or allowance lifecycle was found; MOTIVE inspects it read-only.
- **Real-wallet evidence is one isolated Adena run** (block 1865115) driven by a Playwright harness that (a) switched Adena to popup-approval mode and (b) pointed the wallet's Onyx network entry at the official Onyx RPC because the bundled one lagged the chain. The wallet connect / network-switch / account-change / interruption UI is tested against a scripted wallet double (`scripts/e2e-wallet.mjs`), not additional real-wallet runs. No real phone or mobile wallet run (U08).
- **Coverage**: 4 realms have reviewed, executed write paths (WUGNOT, Dokimi, MOTIVE guards, MOTIVE registry). The 20–30 tested interactive realms / 5–8 rich independent apps stretch targets were **not** reached; one independent mini-app is published live. A bounded read-only measurement (`evidence/coverage-2026-12-15.json`) found 222 of 250 sampled namespace realms render and 221 export callable functions; those are readable/inspectable only.
- **Discovery tiers**: GPAS status of arbitrary realms is not readable from the browser (no CORS), so only MOTIVE's own packages are labelled GPAS-verified; others are "activation unknown" (D03, D20).
- **Composer** composes register / wrap / send with guards; arbitrary realm-call composition and dependency graphs are not supported (E02).
- **Atomic vs sequential comparison** is a single run with injected failure; gas figures are not a benchmark (E24).
- **No third-party security audit.** Adversarial tests are unit/browser tests, not an external penetration test (S03). Contract review is internal (`CONTRACT_REVIEW.md`).
- **Receipts** are node observations decoded and compared with the reviewed plan; they are not light-client proofs.
- **Owner-dependent**: DoraHacks submission, mainnet consent, a human voice-over for the demo (R08).
