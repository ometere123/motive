# Real Adena wallet test (2026-12-14) — official extension, isolated testnet wallet

What ran: `scripts/e2e-adena.mjs` drives the official Adena 1.24.0 extension (Chrome Web Store build) in Playwright persistent Chromium under xvfb against the MOTIVE build, using an isolated Onyx-only wallet `g1ss30m4grvuhyg9jgsh7aqv2ejd3jt5s7g60rga` (funded 1.5 GNOT from the release wallet, receipt `evidence/onyx/receipts/adena-test-funding.receipt.txt`; never the deployment wallet). Result log: `run.json`; screenshots `after-approve.png`, `reconciled.png`.

Verified with the real extension:
- Connection flow (Adena AddEstablish approval) and `GetAccount` returning the expected address; network selection via `SwitchNetwork('onyx-1')` (Adena approval screen).
- Mixed-message transaction: 7 messages (6 `vm.m_call` incl. WUGNOT Deposit with attached coins, plus a `bank.MsgSend`) shown by Adena's own approval screen.
- Rejection path (Cancel) is reported by MOTIVE; nothing broadcast. The MOTIVE sign button stays disabled while the request is unresolved (duplicate-authorization prevention). Review is re-checked against the chain before each request (stale-review refresh).
- Approval returned a transaction hash; independently on Onyx: block 1865115, node result success (e.g. hash `e75dd387052be4797360f29cc20057cd0befe145e5faecc3e81c2e6d9e516af8`), recipient balance 352000 ugnot, wallet WUGNOT balance 2000 after two runs, wallet sequence 2.
- MOTIVE Proof reconciled the hash by itself: found the block, decoded the signed messages from the on-chain bytes, and showed they equal the reviewed plan in content and order. An unrelated hash was rejected.

Findings you should know:
1. Adena 1.24 opens approvals in a browser side panel by default, which automation cannot open. Adena's own stored setting `ADENA_SIDE_PANEL_MODE=false` switches to popup approvals; the test sets it. This is a test-harness choice, not a product change.
2. Adena's bundled Onyx RPC (`onyx.rpc.onbloc.xyz`) was ~4 hours behind the chain head, so a freshly funded account did not exist there and simulation failed with `InvalidPubKeyError` / "Insufficient Fees". The test points the wallet's own Onyx network entry at the official RPC `https://rpc.onyx.testnets.gno.land` (what a user editing the RPC would do). Real users on the stale default could hit this; it is an Adena/infrastructure issue, not MOTIVE's.
3. Adena re-estimates gas and fee (it set ~34,040 ugnot instead of the reviewed 100,000). MOTIVE's reconciliation therefore accepts a fee/gas limit at or below the reviewed maximum and flags anything higher; messages, order and memo must match exactly.

Not shown: a phone/mobile wallet run (no device available), Adena's Memba/other flows, mainnet. The cross-device handoff remains tested only in the browser.
