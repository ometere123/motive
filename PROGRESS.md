# MOTIVE fresh release acceptance ledger

Fresh repository and deployment identity; no acceptance status from the prior release transfers automatically. All 91 original IDs are retained and were audited individually on 2026-12-14 (`scripts/audit-progress.py`): 30 PASS, 52 PARTIAL, 4 NOT RUN, 1 BLOCKED, 4 PENDING (mainnet). The previous ledger is in `historical/PROGRESS.md` (source snapshot counts: {'NOT RUN': 76, 'PASS': 10, 'BLOCKED': 5}). Re-run relevant tests and attach exact commit, network, result, reproducible command and evidence path. Local PASS does not imply public PASS. BLOCKED must name actual dependency and owner/action. Baseline cannot be deferred.

| ID | Requirement | Fresh status | Evidence / next action |
|---|---|---|---|
| F01 | Pinned compatible Gno toolchain and endpoint versions | PASS (local + onyx-1) | scripts/setup-gno.sh pins gno 296f29a/go1.25.9; Onyx status network onyx-1 via `node scripts/verify-onyx.mjs`; evidence/fresh/local-suite-2026-12-14b.log (audited @ 41f8ac9) |
| F02 | Local multi-message execution across two realms | PASS (local + onyx-1) | evidence/onyx/README.md (Dokimi+WUGNOT, multipay); local: evidence/fresh/local-suite-2026-12-14b.log (audited @ 41f8ac9) |
| F03 | Terminating final assertion fails | PASS (local + onyx-1) | evidence/onyx/README.md: failing tx charged fee and consumed sequence, earlier mutations absent (Proof screen re-checks live) (audited @ 41f8ac9) |
| F04 | Repeat F02/F03 on Onyx | PASS (onyx-1) | evidence/onyx/README.md; `node scripts/e2e-ui.mjs` Proof verifies all 11 hashes live (audited @ 41f8ac9) |
| F05 | Read-only guard observes state changed in preceding message | PASS (onyx-1) | Final AssertWugnotExact in dokimi-wugnot-corrected passes only because the preceding Deposit changed state in the same tx (audited @ 41f8ac9) |
| F06 | Direct-user and intermediary caller context differentiated | PASS (local only) | verify-local.sh: intermediary call rejected by AssertOriginCall, direct call accepted. Not repeated on Onyx. (audited @ 41f8ac9) |
| F07 | Actual send envelope and native bank transaction schema | PASS (onyx-1) | payment-corrected / multipay-corrected: exact ugnot sends, balances equal before+amount, no excess funds (receipts) (audited @ 41f8ac9) |
| F08 | Adena mixed multi-message support | BLOCKED | Needs a real Adena wallet on a device. Adapter and refusal rules unit-tested with a labeled mock only (src/wallet.test.ts); no real mixed-message result claimed. (audited @ 41f8ac9) |
| F09 | Real independent realm imports and getter interfaces | PASS (onyx-1) | Dokimi and WUGNOT qfuncs/source read live and composed in real txs; registry app read in `node scripts/e2e-registry-live.mjs` (audited @ 41f8ac9) |
| F10 | Mainnet transaction and deployment cost budget | PARTIAL | Onyx costs measured (evidence/onyx/ledger.json: deploy 2.0M ugnot fee each, call txs 0.5-1.9M). Mainnet estimates and caps pending the separate mainnet phase. (audited @ 41f8ac9) |
| F11 | Public RPC availability and simulation support | PASS (onyx-1) | CORS `*`, chain id, qpaths (4116 paths), qfuncs, qrender, qfile and gnokey dry-run observed live; mainnet repeat pending (audited @ 41f8ac9) |
| C01 | Registry publisher identity bound to runtime caller | PASS (onyx-1) | Entry for key motive-demo-publisher recorded under that caller; spoofed copies rejected by host decoder (verify-registry-local.sh, onyx.test.ts) (audited @ 41f8ac9) |
| C02 | Immutable version/digest, duplicate version rejection | PASS (onyx-1 + local) | v1 then canonical v2 published on Onyx; failed attempt reverted; duplicate/digest/version rules and fork provenance in verify-registry-local.sh; native `gno test` (audited @ 41f8ac9) |
| C03 | Bounded lists and input/storage caps | PASS (native local) | contracts/registry/registry_test.gno quota and list boundary tests (`gno test` ok); 8192-byte payload cap (audited @ 41f8ac9) |
| C04 | Source/Gnoweb registry discoverable | PASS (onyx-1) | Host decodes registry Render pages and verifies digest per entry (`node scripts/e2e-registry-live.mjs`) (audited @ 41f8ac9) |
| C05 | Guard is noncustodial and read-only | PARTIAL | Guard has no coin handling or callbacks (CONTRACT_REVIEW.md); self-review only, no independent audit (audited @ 41f8ac9) |
| C06 | Native and supported token balance guards | PARTIAL | Native and WUGNOT exact guards pass on Onyx; wrong-token/denom/overflow negatives are SDK-side unit tests, not chain-side (audited @ 41f8ac9) |
| C07 | Supported allowance and non-financial assertions | PARTIAL | AssertWugnotAllowanceExact exists but was not executed; no allowance flow is offered (audited @ 41f8ac9) |
| C08 | Deadline and stale precondition guards | PASS (onyx-1) | Expired deadline reverted tx (rollback-failing); wrong final balance reverted tx (dokimi-wugnot-failing) (audited @ 41f8ac9) |
| C09 | Contract auth and storage abuse | PARTIAL | Unexpected sent coins/strings covered by native tests for registry; guards lack dedicated abuse suite (audited @ 41f8ac9) |
| C10 | No stateful snapshot replay or unbounded mutation | PARTIAL | Starting values bound into plan and re-observed (onyx.test.ts, policy tests); cross-chain replay covered by chain-id binding; no dedicated adversarial chain test (audited @ 41f8ac9) |
| D01 | Enumerate supported active package inventory | PASS (onyx-1) | `node packages/cli/dist/bin.js discover --network onyx-1 --out f.json`: 4116 observed paths, height, timestamp, mayBeIncomplete=false (audited @ 41f8ac9) |
| D02 | Group projects without equating package count with apps | PASS (onyx-1) | Packages grouped into projects with versions collapsed and provenance labels (packages/sdk/src/catalogue.test.ts; scripts/e2e-composer.mjs on live discovery: 4122 packages → 2449 projects) (audited @ 41f8ac9) |
| D03 | Deployed vs inert/unknown/missing | PARTIAL | Realms are classified verified-active (MOTIVE: digest + GPAS passed) vs deployed-activation-unknown; the GPAS status page sends no CORS headers so arbitrary realms cannot be checked from the browser (audited @ 41f8ac9) |
| D04 | Search apps, actions, categories and recipes | PASS (onyx-1) | Search over projects, namespaces, categories, host actions and recipes (catalogue.test.ts; e2e-composer.mjs live) (audited @ 41f8ac9) |
| D05 | Import unfamiliar deployed realm | PARTIAL | Any realm path can be inspected through the same pipeline (Apps); no judge-run evidence recorded (audited @ 41f8ac9) |
| D06 | Native Render content | PASS (unit+live) | Safe Markdown subset rendered from a typed AST (headings, lists, code, bold, https/same-realm links) with raw-text toggle; live registry Render shown formatted (markdown.test.ts, Rich.test.tsx) (audited @ 41f8ac9) |
| D07 | Typed generic forms | PASS (live+unit) | Typed forms generated from live qfuncs and validated per type (interface.test.ts; scripts/e2e-interface.mjs against Onyx) (audited @ 41f8ac9) |
| D08 | Unsupported exported function | PASS (browser) | Unsupported signatures expose no call controls; the unsupported case is a labelled synthetic qfuncs response because no stable live example exists (scripts/e2e-interface.mjs) (audited @ 41f8ac9) |
| D09 | Genuine reviewed interactive app | PARTIAL | Dokimi register + WUGNOT deposit executed on Onyx via the release signer; user-wallet authorized write not demonstrated (audited @ 41f8ac9) |
| D10 | Declarative manifest schema validation | PASS (unit) | packages/schema tests: unknown fields, executable content, unbounded views rejected (audited @ 41f8ac9) |
| D11 | Host safe rendering | PASS (unit) | Adversarial suites: markdown.test.ts (script/img/iframe/style/javascript:/data:/bidi/control chars/huge input) and Rich.test.tsx (rendered markup contains only allowlisted tags and attributes) (audited @ 41f8ac9) |
| D12 | Rich app rendering | PARTIAL | Manifest components limited to text/read/action; registry app renders without host change (audited @ 41f8ac9) |
| D13 | Manifest actions share host review and wallet | PARTIAL | Manifest action routes to the host Composer review; only the WUGNOT wrap adapter exists (audited @ 41f8ac9) |
| D14 | Install/uninstall app and version | PARTIAL | Install/remove implemented on-device (ManifestPreview); browser test not written (audited @ 41f8ac9) |
| D15 | Publisher wizard validates live contract | PARTIAL | Studio checks registry source digest, realm render and adapter allowlist; no invalid-input matrix (audited @ 41f8ac9) |
| D16 | Publish independent integration without host redeploy | PASS (onyx-1) | Second account published; built host lists and reads it live: `node scripts/e2e-registry-live.mjs` (audited @ 41f8ac9) |
| D17 | Fork and deprecate | PARTIAL | Version history incl. deprecated rows and fork provenance shown live from Onyx; unsigned Fork/Deprecate exports built and verified in browser (registry.test.ts, e2e-registry-live.mjs); fork/deprecate proven on a local chain, not executed on Onyx (budget) (audited @ 41f8ac9) |
| D18 | Curation and provenance | PARTIAL | Registry entries labeled as registry publisher; no verified/reviewed tiers implemented (audited @ 41f8ac9) |
| D19 | Open integration SDK | PARTIAL | @motive-gno packages exported and cleanly installable (evidence/fresh/npm-registry-clean-install-2026-12-14.log); registryPage/loadDeployment usable by an independent consumer; registry listing from an npm-installed CLI 0.2.0: evidence/fresh/cli-0.2.0-registry-from-npm.log (audited @ 41f8ac9) |
| D20 | Availability classification | PARTIAL | Per-network counts of packages, projects, namespaces, verified-active and activation-unknown are shown on Apps; GPAS-pending/failed states are not distinguishable without a readable GPAS source (audited @ 41f8ac9) |
| E01 | Outcome-first supported team payment | PARTIAL | Composer: wrap + up to 4 recipients + reserve; no approval-policy field (audited @ 41f8ac9) |
| E02 | Visual manual composition | PARTIAL | Visual step-order composer for the three supported actions (register, wrap, send) with keyboard-operable reordering; guards stay first/last and the reviewed tx reflects the order (onyx.test.ts, e2e-composer.mjs). Arbitrary realm-call composition and dependency graphs are not supported (audited @ 41f8ac9) |
| E03 | Deterministic planner | PASS (unit) | plan.test.ts: deterministic plans, canonical JSON (audited @ 41f8ac9) |
| E04 | Exact integer accounting | PASS (unit) | onyx.test.ts exact balances above Number precision, overflow rejection (audited @ 41f8ac9) |
| E05 | Plan bounds and dependency checks | PARTIAL | Message-count and amount bounds tested; MsgRun semantics not supported/claimed (audited @ 41f8ac9) |
| E06 | Atomic and procedure labels | PARTIAL | Only single-transaction plans are produced and labeled; no cross-transaction procedure UI (audited @ 41f8ac9) |
| E07 | Actual baseline and final conditions | PASS (onyx-1 + unit) | Baseline/final guards bind recipient deltas, reserve, deadline (multipay, dokimi-wugnot, onyx.test.ts); stale/changed state rejected in tests (audited @ 41f8ac9) |
| E08 | Compiler canonical plan identity | PARTIAL | Digest binds network/signer/order/fee (plan.test.ts); cross-language vectors not produced (audited @ 41f8ac9) |
| E09 | Transaction review | PARTIAL | Review lists ordered calls, max debit, gas, storage; tier/approval scope text partial; browser flow not recorded (audited @ 41f8ac9) |
| E10 | Hard failure and unknown handling | PARTIAL | Stale/unsupported requirements throw and block review; no UI override exists; matrix not exhaustive (audited @ 41f8ac9) |
| E11 | Simulation provenance | PARTIAL | Signer pipeline dry-runs before broadcast; host labels untested workflows; no simulation receipt UI (audited @ 41f8ac9) |
| E12 | Signed-message preservation | PARTIAL | compareDecodedTransaction rejects reordered/appended/changed-fee (unit); wallet byte comparison not exercised (audited @ 41f8ac9) |
| E13 | Wrong chain, signer or changed plan | PASS (unit) | Wrong chain/signer/changed plan rejected: plan.test.ts, onyx.test.ts, src/wallet.test.ts, signer/policy.test.ts (audited @ 41f8ac9) |
| E14 | Replay and duplicate submission | PARTIAL | Signer ledger enforces replay and unknown-submission locks (policy tests); host UI attempt persistence limited to Activity history (audited @ 41f8ac9) |
| E15 | Actual native transfer + independent app call | PASS (onyx-1) | native sends + independent WUGNOT/Dokimi calls in one tx (receipts) (audited @ 41f8ac9) |
| E16 | Flagship independent financial composition | PARTIAL | WUGNOT + Dokimi composition proven; GnoSwap explicitly unsupported (no verified executable liquidity route) (audited @ 41f8ac9) |
| E17 | Deliberate failure after earlier mutation | PASS (onyx-1) | dokimi-wugnot-failing: both app mutations absent afterwards; fee charged; sequence advanced (audited @ 41f8ac9) |
| E18 | Corrected outcome | PASS (onyx-1) | dokimi-wugnot-corrected: Dokimi count 3, WUGNOT 100000, read back (audited @ 41f8ac9) |
| E19 | Non-trading use case | PASS (onyx-1) | Dokimi experiment registration (research domain) protected by the same guard engine (audited @ 41f8ac9) |
| E20 | Recipe publish, import and reuse | PARTIAL | Recipe import, parameter editing and reuse with new inputs feed the normal host review (recipe-intent.test.ts, e2e-composer.mjs); unapproved adapters fail closed. Recipe publication to the registry is proven (rollback-probe) but the host does not yet list registry recipes for one-click import (audited @ 41f8ac9) |
| E21 | SDK and CLI reproduce same recipe | PARTIAL | CLI plan/verify/compare reproduce plan semantics offline and the npm-installed CLI reads the same Onyx registry entry (evidence/fresh/cli-0.2.0-registry-from-npm.log); independent public execution from SDK/CLI not recorded (audited @ 41f8ac9) |
| E22 | Public verification | PARTIAL | Proof/Activity fetch exact block by height+hash and compare node result; message decoding and rejection of unrelated hash tested only in unit tests (audited @ 41f8ac9) |
| E23 | Receipts not manufactured | PARTIAL | Node-observation labels limit claims; separate pending/unknown/simulation states not all surfaced in UI (audited @ 41f8ac9) |
| E24 | Baseline comparisons | PASS (onyx-1, single run) | Sequential baseline measured on Onyx: send committed and stayed after the later assertion failed; 2 txs / 1.1M ugnot vs atomic 1 tx / 0.5M, send reverted (evidence/fresh/baseline-comparison.md) (audited @ 41f8ac9) |
| E25 | Negative tests | PARTIAL | Negative tests across plan, SDK, schema and policy; not mapped one-to-one to the listed cases (audited @ 41f8ac9) |
| U01 | Guest home/discover/app/receipt | PARTIAL | Home/Apps/Proof/Activity browse without login with live data and error states; app receipt flow partial (audited @ 41f8ac9) |
| U02 | Address-only and wallet contexts | PARTIAL | Address-only view labeled; signer mismatch refused in wallet adapter; balance hide toggle; network-change reset implemented, browser test absent (audited @ 41f8ac9) |
| U03 | Shared workspace | PASS (unit+chromium) | Pins, installed apps, drafts and observed transactions stored locally; validated JSON export/import and per-app permissions view (workspace.test.ts, scripts/e2e-workspace.mjs) (audited @ 41f8ac9) |
| U04 | Mobile 320/390/430 widths | PASS (local build, chromium) | scripts/e2e-ui.mjs at 320/390/430: no horizontal overflow, axe clean, labeled dock; real iOS/Android not tested (audited @ 41f8ac9) |
| U05 | Tablet 768/820/1024 portrait/landscape | PASS (local build, chromium) | scripts/e2e-ui.mjs at 768/820/1024 portrait and 1024 landscape; no dedicated split view (audited @ 41f8ac9) |
| U06 | Desktop 1280/1440+ | PASS (local build, chromium) | scripts/e2e-ui.mjs at 1280/1440; scripts/e2e-a11y.mjs scripts a keyboard-only walk of every route with visible-focus checks and Enter activation (audited @ 41f8ac9) |
| U07 | Light/dark and accessibility | PASS (local build, chromium) | axe wcag2a/aa/21aa + best-practice zero violations in light and dark on all routes (e2e-ui.mjs); keyboard focus, reduced motion, 400% zoom reflow and 200% text size in evidence/fresh/e2e-a11y-2026-12-14.log; no screen-reader (VoiceOver/TalkBack) session run (audited @ 41f8ac9) |
| U08 | Mobile wallet capability/handoff | PARTIAL | Adena adapter with strict account/network checks and URL-fragment cross-device handoff (unit + browser tests); no real wallet or phone run (audited @ 41f8ac9) |
| U09 | Compose/review/receipt UX | PARTIAL | Review, Proof verdicts and receipts implemented; design review against TALLY/ASSAY goals not formalized (audited @ 41f8ac9) |
| U10 | Public app detail/publisher/developer pages | PARTIAL | Realm detail with original link and developer page; publisher pages limited (audited @ 41f8ac9) |
| U11 | Offline and RPC interruption | PARTIAL | `node scripts/e2e-pwa.mjs`: offline shell, draft recovery, no offline transaction; RPC-interruption states partially covered (audited @ 41f8ac9) |
| U12 | No inert/dead controls | PASS (heuristic, chromium) | scripts/e2e-controls.mjs clicks every enabled button and internal link on all six routes and requires an observable effect (DOM, URL, storage, request, focus, download or validation): 80 controls, 0 inert; controls needing wallet or valid input show validation or disabled states (audited @ 41f8ac9) |
| S01 | Secrets and custody | PASS | git grep for key/armor/token patterns clean; keys only in encrypted R2 backup; signer never in frontend; isolated demo wallets (audited @ 41f8ac9) |
| S02 | Secure transport | PARTIAL | RPC allowlist and network check in SDK; CSP in vercel.json; bounded responses; limits not fuzzed (audited @ 41f8ac9) |
| S03 | Security tests | PARTIAL | Malicious manifest, stale state, malformed RPC, wrong chain, bad hash, replay, tampered handoff covered by unit/browser tests; not exhaustive (audited @ 41f8ac9) |
| S04 | CI | PARTIAL | .github workflow defined; `npm run verify` works without Actions; GitHub run not confirmed this session (audited @ 41f8ac9) |
| S05 | Free-tier design | PARTIAL | Static hosting, no API keys, free RPC; cost documentation incomplete (audited @ 41f8ac9) |
| R01 | Onyx deployment activation | PASS (onyx-1) | Three packages, GPAS passed, qfile digests match (`node scripts/verify-onyx.mjs`), deployer retained (audited @ 41f8ac9) |
| R02 | Mainnet deployment | PENDING (mainnet phase) | Mainnet prohibited until separate authorization (audited @ 41f8ac9) |
| R03 | Mainnet actual execution | PENDING (mainnet phase) | Mainnet prohibited until separate authorization (audited @ 41f8ac9) |
| R04 | Mainnet release | PENDING (mainnet phase) | Mainnet prohibited until separate authorization (audited @ 41f8ac9) |
| R05 | Independent proof | PENDING (mainnet phase) | Mainnet prohibited until separate authorization (audited @ 41f8ac9) |
| R06 | Documentation and demo | PARTIAL | Repo, JUDGE.md, README exist; 3-minute video, screenshots set and final links outstanding (audited @ 41f8ac9) |
| R07 | Honest competitive evidence | PASS (bounded) | COMPETITIVE.md: Memba and RealmFlow described from public READMEs only (not run); sequential-vs-rollback measured on Onyx (evidence/fresh/baseline-comparison.md); no broad first claim (audited @ 41f8ac9) |
| R08 | Final owner blockers | PARTIAL | Owner-dependent items: DoraHacks account submission, wallet/device testing, mainnet consent (audited @ 41f8ac9) |
