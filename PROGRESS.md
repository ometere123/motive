# MOTIVE fresh release acceptance ledger

Fresh repository and deployment identity; no acceptance status from the prior release transfers automatically. All 91 original IDs are retained and were audited individually on 2026-12-14 (`scripts/audit-progress.py`): 30 PASS, 52 PARTIAL, 4 NOT RUN, 1 BLOCKED, 4 PENDING (mainnet). The previous ledger is in `historical/PROGRESS.md` (source snapshot counts: {'NOT RUN': 76, 'PASS': 10, 'BLOCKED': 5}). Re-run relevant tests and attach exact commit, network, result, reproducible command and evidence path. Local PASS does not imply public PASS. BLOCKED must name actual dependency and owner/action. Baseline cannot be deferred.

| ID | Requirement | Fresh status | Evidence / next action |
|---|---|---|---|
| F01 | Pinned compatible Gno toolchain and endpoint versions | PASS (local + onyx-1) | scripts/setup-gno.sh pins gno 296f29a/go1.25.9; Onyx status network onyx-1 via `node scripts/verify-onyx.mjs`; evidence/fresh/local-suite-2026-12-14b.log (audited @ 60340e9) |
| F02 | Local multi-message execution across two realms | PASS (local + onyx-1) | evidence/onyx/README.md (Dokimi+WUGNOT, multipay); local: evidence/fresh/local-suite-2026-12-14b.log (audited @ 60340e9) |
| F03 | Terminating final assertion fails | PASS (local + onyx-1) | evidence/onyx/README.md: failing tx charged fee and consumed sequence, earlier mutations absent (Proof screen re-checks live) (audited @ 60340e9) |
| F04 | Repeat F02/F03 on Onyx | PASS (onyx-1) | evidence/onyx/README.md; `node scripts/e2e-ui.mjs` Proof verifies all 11 hashes live (audited @ 60340e9) |
| F05 | Read-only guard observes state changed in preceding message | PASS (onyx-1) | Final AssertWugnotExact in dokimi-wugnot-corrected passes only because the preceding Deposit changed state in the same tx (audited @ 60340e9) |
| F06 | Direct-user and intermediary caller context differentiated | PASS (local only) | verify-local.sh: intermediary call rejected by AssertOriginCall, direct call accepted. Not repeated on Onyx. (audited @ 60340e9) |
| F07 | Actual send envelope and native bank transaction schema | PASS (onyx-1) | payment-corrected / multipay-corrected: exact ugnot sends, balances equal before+amount, no excess funds (receipts) (audited @ 60340e9) |
| F08 | Adena mixed multi-message support | BLOCKED | Needs a real Adena wallet on a device. Adapter and refusal rules unit-tested with a labeled mock only (src/wallet.test.ts); no real mixed-message result claimed. (audited @ 60340e9) |
| F09 | Real independent realm imports and getter interfaces | PASS (onyx-1) | Dokimi and WUGNOT qfuncs/source read live and composed in real txs; registry app read in `node scripts/e2e-registry-live.mjs` (audited @ 60340e9) |
| F10 | Mainnet transaction and deployment cost budget | PARTIAL | Onyx costs measured (evidence/onyx/ledger.json: deploy 2.0M ugnot fee each, call txs 0.5-1.9M). Mainnet estimates and caps pending the separate mainnet phase. (audited @ 60340e9) |
| F11 | Public RPC availability and simulation support | PASS (onyx-1) | CORS `*`, chain id, qpaths (4116 paths), qfuncs, qrender, qfile and gnokey dry-run observed live; mainnet repeat pending (audited @ 60340e9) |
| C01 | Registry publisher identity bound to runtime caller | PASS (onyx-1) | Entry for key motive-demo-publisher recorded under that caller; spoofed copies rejected by host decoder (verify-registry-local.sh, onyx.test.ts) (audited @ 60340e9) |
| C02 | Immutable version/digest, duplicate version rejection | PASS (onyx-1 + local) | v1 then canonical v2 published on Onyx; failed attempt reverted; duplicate/digest/version rules and fork provenance in verify-registry-local.sh; native `gno test` (audited @ 60340e9) |
| C03 | Bounded lists and input/storage caps | PASS (native local) | contracts/registry/registry_test.gno quota and list boundary tests (`gno test` ok); 8192-byte payload cap (audited @ 60340e9) |
| C04 | Source/Gnoweb registry discoverable | PASS (onyx-1) | Host decodes registry Render pages and verifies digest per entry (`node scripts/e2e-registry-live.mjs`) (audited @ 60340e9) |
| C05 | Guard is noncustodial and read-only | PARTIAL | Guard has no coin handling or callbacks (CONTRACT_REVIEW.md); self-review only, no independent audit (audited @ 60340e9) |
| C06 | Native and supported token balance guards | PARTIAL | Native and WUGNOT exact guards pass on Onyx; wrong-token/denom/overflow negatives are SDK-side unit tests, not chain-side (audited @ 60340e9) |
| C07 | Supported allowance and non-financial assertions | PARTIAL | AssertWugnotAllowanceExact exists but was not executed; no allowance flow is offered (audited @ 60340e9) |
| C08 | Deadline and stale precondition guards | PASS (onyx-1) | Expired deadline reverted tx (rollback-failing); wrong final balance reverted tx (dokimi-wugnot-failing) (audited @ 60340e9) |
| C09 | Contract auth and storage abuse | PARTIAL | Unexpected sent coins/strings covered by native tests for registry; guards lack dedicated abuse suite (audited @ 60340e9) |
| C10 | No stateful snapshot replay or unbounded mutation | PARTIAL | Starting values bound into plan and re-observed (onyx.test.ts, policy tests); cross-chain replay covered by chain-id binding; no dedicated adversarial chain test (audited @ 60340e9) |
| D01 | Enumerate supported active package inventory | PASS (onyx-1) | `node packages/cli/dist/bin.js discover --network onyx-1 --out f.json`: 4116 observed paths, height, timestamp, mayBeIncomplete=false (audited @ 60340e9) |
| D02 | Group projects without equating package count with apps | PARTIAL | Namespace count is shown; project-level dedupe/provenance grouping is not implemented (audited @ 60340e9) |
| D03 | Deployed vs inert/unknown/missing | PARTIAL | GPAS status verified manually for MOTIVE packages; host does not yet classify arbitrary realms by GPAS (audited @ 60340e9) |
| D04 | Search apps, actions, categories and recipes | PARTIAL | Path search and category filter implemented; action/recipe search not implemented (audited @ 60340e9) |
| D05 | Import unfamiliar deployed realm | PARTIAL | Any realm path can be inspected through the same pipeline (Apps); no judge-run evidence recorded (audited @ 60340e9) |
| D06 | Native Render content | PARTIAL | Live Render shown as untrusted plain text with original link; no rich Markdown rendering (audited @ 60340e9) |
| D07 | Typed generic forms | PARTIAL | Typed forms from qfuncs with bounds (interface.test.ts); browser form flow not evidenced (audited @ 60340e9) |
| D08 | Unsupported exported function | PARTIAL | Unsupported functions listed without write controls; browser evidence missing (audited @ 60340e9) |
| D09 | Genuine reviewed interactive app | PARTIAL | Dokimi register + WUGNOT deposit executed on Onyx via the release signer; user-wallet authorized write not demonstrated (audited @ 60340e9) |
| D10 | Declarative manifest schema validation | PASS (unit) | packages/schema tests: unknown fields, executable content, unbounded views rejected (audited @ 60340e9) |
| D11 | Host safe rendering | PARTIAL | All chain text rendered as text nodes; dedicated XSS/markdown/CSS injection suite not written (audited @ 60340e9) |
| D12 | Rich app rendering | PARTIAL | Manifest components limited to text/read/action; registry app renders without host change (audited @ 60340e9) |
| D13 | Manifest actions share host review and wallet | PARTIAL | Manifest action routes to the host Composer review; only the WUGNOT wrap adapter exists (audited @ 60340e9) |
| D14 | Install/uninstall app and version | PARTIAL | Install/remove implemented on-device (ManifestPreview); browser test not written (audited @ 60340e9) |
| D15 | Publisher wizard validates live contract | PARTIAL | Studio checks registry source digest, realm render and adapter allowlist; no invalid-input matrix (audited @ 60340e9) |
| D16 | Publish independent integration without host redeploy | PASS (onyx-1) | Second account published; built host lists and reads it live: `node scripts/e2e-registry-live.mjs` (audited @ 60340e9) |
| D17 | Fork and deprecate | PARTIAL | Fork and deprecate proven locally (verify-registry-local.sh); not executed on Onyx (budget); no host UI for history (audited @ 60340e9) |
| D18 | Curation and provenance | PARTIAL | Registry entries labeled as registry publisher; no verified/reviewed tiers implemented (audited @ 60340e9) |
| D19 | Open integration SDK | PARTIAL | @motive-gno packages exported and cleanly installable (evidence/fresh/npm-registry-clean-install-2026-12-14.log); registryPage/loadDeployment usable by an independent consumer; registry listing from an npm-installed CLI 0.2.0: evidence/fresh/cli-0.2.0-registry-from-npm.log (audited @ 60340e9) |
| D20 | Availability classification | NOT RUN | Availability-classification counts per chain not implemented (audited @ 60340e9) |
| E01 | Outcome-first supported team payment | PARTIAL | Composer: wrap + up to 4 recipients + reserve; no approval-policy field (audited @ 60340e9) |
| E02 | Visual manual composition | NOT RUN | Only recipient reordering exists; no general visual composer (audited @ 60340e9) |
| E03 | Deterministic planner | PASS (unit) | plan.test.ts: deterministic plans, canonical JSON (audited @ 60340e9) |
| E04 | Exact integer accounting | PASS (unit) | onyx.test.ts exact balances above Number precision, overflow rejection (audited @ 60340e9) |
| E05 | Plan bounds and dependency checks | PARTIAL | Message-count and amount bounds tested; MsgRun semantics not supported/claimed (audited @ 60340e9) |
| E06 | Atomic and procedure labels | PARTIAL | Only single-transaction plans are produced and labeled; no cross-transaction procedure UI (audited @ 60340e9) |
| E07 | Actual baseline and final conditions | PASS (onyx-1 + unit) | Baseline/final guards bind recipient deltas, reserve, deadline (multipay, dokimi-wugnot, onyx.test.ts); stale/changed state rejected in tests (audited @ 60340e9) |
| E08 | Compiler canonical plan identity | PARTIAL | Digest binds network/signer/order/fee (plan.test.ts); cross-language vectors not produced (audited @ 60340e9) |
| E09 | Transaction review | PARTIAL | Review lists ordered calls, max debit, gas, storage; tier/approval scope text partial; browser flow not recorded (audited @ 60340e9) |
| E10 | Hard failure and unknown handling | PARTIAL | Stale/unsupported requirements throw and block review; no UI override exists; matrix not exhaustive (audited @ 60340e9) |
| E11 | Simulation provenance | PARTIAL | Signer pipeline dry-runs before broadcast; host labels untested workflows; no simulation receipt UI (audited @ 60340e9) |
| E12 | Signed-message preservation | PARTIAL | compareDecodedTransaction rejects reordered/appended/changed-fee (unit); wallet byte comparison not exercised (audited @ 60340e9) |
| E13 | Wrong chain, signer or changed plan | PASS (unit) | Wrong chain/signer/changed plan rejected: plan.test.ts, onyx.test.ts, src/wallet.test.ts, signer/policy.test.ts (audited @ 60340e9) |
| E14 | Replay and duplicate submission | PARTIAL | Signer ledger enforces replay and unknown-submission locks (policy tests); host UI attempt persistence limited to Activity history (audited @ 60340e9) |
| E15 | Actual native transfer + independent app call | PASS (onyx-1) | native sends + independent WUGNOT/Dokimi calls in one tx (receipts) (audited @ 60340e9) |
| E16 | Flagship independent financial composition | PARTIAL | WUGNOT + Dokimi composition proven; GnoSwap explicitly unsupported (no verified executable liquidity route) (audited @ 60340e9) |
| E17 | Deliberate failure after earlier mutation | PASS (onyx-1) | dokimi-wugnot-failing: both app mutations absent afterwards; fee charged; sequence advanced (audited @ 60340e9) |
| E18 | Corrected outcome | PASS (onyx-1) | dokimi-wugnot-corrected: Dokimi count 3, WUGNOT 100000, read back (audited @ 60340e9) |
| E19 | Non-trading use case | PASS (onyx-1) | Dokimi experiment registration (research domain) protected by the same guard engine (audited @ 60340e9) |
| E20 | Recipe publish, import and reuse | PARTIAL | Recipe published to registry (rollback-probe); import/reuse with new inputs in host not demonstrated (audited @ 60340e9) |
| E21 | SDK and CLI reproduce same recipe | PARTIAL | CLI plan/verify/compare reproduce plan semantics offline and the npm-installed CLI reads the same Onyx registry entry (evidence/fresh/cli-0.2.0-registry-from-npm.log); independent public execution from SDK/CLI not recorded (audited @ 60340e9) |
| E22 | Public verification | PARTIAL | Proof/Activity fetch exact block by height+hash and compare node result; message decoding and rejection of unrelated hash tested only in unit tests (audited @ 60340e9) |
| E23 | Receipts not manufactured | PARTIAL | Node-observation labels limit claims; separate pending/unknown/simulation states not all surfaced in UI (audited @ 60340e9) |
| E24 | Baseline comparisons | NOT RUN | Sequential-vs-atomic measured comparison not run (budget preserved) (audited @ 60340e9) |
| E25 | Negative tests | PARTIAL | Negative tests across plan, SDK, schema and policy; not mapped one-to-one to the listed cases (audited @ 60340e9) |
| U01 | Guest home/discover/app/receipt | PARTIAL | Home/Apps/Proof/Activity browse without login with live data and error states; app receipt flow partial (audited @ 60340e9) |
| U02 | Address-only and wallet contexts | PARTIAL | Address-only view labeled; signer mismatch refused in wallet adapter; balance hide toggle; network-change reset implemented, browser test absent (audited @ 60340e9) |
| U03 | Shared workspace | PARTIAL | Pins, installed apps and drafts stored locally; export/import and permission view missing (audited @ 60340e9) |
| U04 | Mobile 320/390/430 widths | PASS (local build, chromium) | scripts/e2e-ui.mjs at 320/390/430: no horizontal overflow, axe clean, labeled dock; real iOS/Android not tested (audited @ 60340e9) |
| U05 | Tablet 768/820/1024 portrait/landscape | PASS (local build, chromium) | scripts/e2e-ui.mjs at 768/820/1024 portrait and 1024 landscape; no dedicated split view (audited @ 60340e9) |
| U06 | Desktop 1280/1440+ | PASS (local build, chromium) | scripts/e2e-ui.mjs at 1280/1440; keyboard-only walk-through not scripted (audited @ 60340e9) |
| U07 | Light/dark and accessibility | PARTIAL | axe wcag2a/aa/21aa + best-practice: zero violations in light and dark on all routes; reduced-motion and zoom not tested (audited @ 60340e9) |
| U08 | Mobile wallet capability/handoff | PARTIAL | Adena adapter with strict account/network checks and URL-fragment cross-device handoff (unit + browser tests); no real wallet or phone run (audited @ 60340e9) |
| U09 | Compose/review/receipt UX | PARTIAL | Review, Proof verdicts and receipts implemented; design review against TALLY/ASSAY goals not formalized (audited @ 60340e9) |
| U10 | Public app detail/publisher/developer pages | PARTIAL | Realm detail with original link and developer page; publisher pages limited (audited @ 60340e9) |
| U11 | Offline and RPC interruption | PARTIAL | `node scripts/e2e-pwa.mjs`: offline shell, draft recovery, no offline transaction; RPC-interruption states partially covered (audited @ 60340e9) |
| U12 | No inert/dead controls | PARTIAL | Controls exercised in browser tests; no full dead-control sweep (audited @ 60340e9) |
| S01 | Secrets and custody | PASS | git grep for key/armor/token patterns clean; keys only in encrypted R2 backup; signer never in frontend; isolated demo wallets (audited @ 60340e9) |
| S02 | Secure transport | PARTIAL | RPC allowlist and network check in SDK; CSP in vercel.json; bounded responses; limits not fuzzed (audited @ 60340e9) |
| S03 | Security tests | PARTIAL | Malicious manifest, stale state, malformed RPC, wrong chain, bad hash, replay, tampered handoff covered by unit/browser tests; not exhaustive (audited @ 60340e9) |
| S04 | CI | PARTIAL | .github workflow defined; `npm run verify` works without Actions; GitHub run not confirmed this session (audited @ 60340e9) |
| S05 | Free-tier design | PARTIAL | Static hosting, no API keys, free RPC; cost documentation incomplete (audited @ 60340e9) |
| R01 | Onyx deployment activation | PASS (onyx-1) | Three packages, GPAS passed, qfile digests match (`node scripts/verify-onyx.mjs`), deployer retained (audited @ 60340e9) |
| R02 | Mainnet deployment | PENDING (mainnet phase) | Mainnet prohibited until separate authorization (audited @ 60340e9) |
| R03 | Mainnet actual execution | PENDING (mainnet phase) | Mainnet prohibited until separate authorization (audited @ 60340e9) |
| R04 | Mainnet release | PENDING (mainnet phase) | Mainnet prohibited until separate authorization (audited @ 60340e9) |
| R05 | Independent proof | PENDING (mainnet phase) | Mainnet prohibited until separate authorization (audited @ 60340e9) |
| R06 | Documentation and demo | PARTIAL | Repo, JUDGE.md, README exist; 3-minute video, screenshots set and final links outstanding (audited @ 60340e9) |
| R07 | Honest competitive evidence | NOT RUN | Competitor comparison evidence not produced (audited @ 60340e9) |
| R08 | Final owner blockers | PARTIAL | Owner-dependent items: DoraHacks account submission, wallet/device testing, mainnet consent (audited @ 60340e9) |
