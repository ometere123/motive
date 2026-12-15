# Acceptance matrix (2026-12-15)

PASS 79 · PARTIAL 8 · PENDING 4 (R02–R05, mainnet). Strict testnet completion 79/87 = **90.8%**; weighted (PARTIAL = 0.5) **95.4%**; four mainnet IDs excluded. PARTIAL rows: F10, D03, D20, E02, E16, U08, S03, R08 — see PROGRESS.md for the named gap of each. 100% of the baseline was **not** reached; remaining gaps are labelled, not hidden.

| ID | Requirement | Status |
|---|---|---|
| F01 | Pinned compatible Gno toolchain and endpoint versions | PASS (local + onyx-1) |
| F02 | Local multi-message execution across two realms | PASS (local + onyx-1) |
| F03 | Terminating final assertion fails | PASS (local + onyx-1) |
| F04 | Repeat F02/F03 on Onyx | PASS (onyx-1) |
| F05 | Read-only guard observes state changed in preceding message | PASS (onyx-1) |
| F06 | Direct-user and intermediary caller context differentiated | PASS (local only) |
| F07 | Actual send envelope and native bank transaction schema | PASS (onyx-1) |
| F08 | Adena mixed multi-message support | PASS (onyx-1, desktop Adena) |
| F09 | Real independent realm imports and getter interfaces | PASS (onyx-1) |
| F10 | Mainnet transaction and deployment cost budget | PARTIAL |
| F11 | Public RPC availability and simulation support | PASS (onyx-1) |
| C01 | Registry publisher identity bound to runtime caller | PASS (onyx-1) |
| C02 | Immutable version/digest, duplicate version rejection | PASS (onyx-1 + local) |
| C03 | Bounded lists and input/storage caps | PASS (native local) |
| C04 | Source/Gnoweb registry discoverable | PASS (onyx-1) |
| C05 | Guard is noncustodial and read-only | PASS (self-review + tests) |
| C06 | Native and supported token balance guards | PASS (local chain + onyx-1) |
| C07 | Supported allowance and non-financial assertions | PASS (local chain) |
| C08 | Deadline and stale precondition guards | PASS (onyx-1) |
| C09 | Contract auth and storage abuse | PASS (local chain) |
| C10 | No stateful snapshot replay or unbounded mutation | PASS (local chain + unit) |
| D01 | Enumerate supported active package inventory | PASS (onyx-1) |
| D02 | Group projects without equating package count with apps | PASS (onyx-1) |
| D03 | Deployed vs inert/unknown/missing | PARTIAL |
| D04 | Search apps, actions, categories and recipes | PASS (onyx-1) |
| D05 | Import unfamiliar deployed realm | PASS (onyx-1 browser) |
| D06 | Native Render content | PASS (unit+live) |
| D07 | Typed generic forms | PASS (live+unit) |
| D08 | Unsupported exported function | PASS (browser) |
| D09 | Genuine reviewed interactive app | PASS (onyx-1) |
| D10 | Declarative manifest schema validation | PASS (unit) |
| D11 | Host safe rendering | PASS (unit) |
| D12 | Rich app rendering | PASS (onyx-1) |
| D13 | Manifest actions share host review and wallet | PASS (onyx-1) |
| D14 | Install/uninstall app and version | PASS (browser) |
| D15 | Publisher wizard validates live contract | PASS (unit + live reads) |
| D16 | Publish independent integration without host redeploy | PASS (onyx-1) |
| D17 | Fork and deprecate | PASS (onyx-1) |
| D18 | Curation and provenance | PASS (onyx-1) |
| D19 | Open integration SDK | PASS (npm 0.3.0) |
| D20 | Availability classification | PARTIAL |
| E01 | Outcome-first supported team payment | PASS (onyx-1 review) |
| E02 | Visual manual composition | PARTIAL |
| E03 | Deterministic planner | PASS (unit) |
| E04 | Exact integer accounting | PASS (unit) |
| E05 | Plan bounds and dependency checks | PASS (unit) |
| E06 | Atomic and procedure labels | PASS (onyx-1 review) |
| E07 | Actual baseline and final conditions | PASS (onyx-1 + unit) |
| E08 | Compiler canonical plan identity | PASS (cross-language) |
| E09 | Transaction review | PASS (onyx-1 review) |
| E10 | Hard failure and unknown handling | PASS (unit + browser) |
| E11 | Simulation provenance | PASS (labels) |
| E12 | Signed-message preservation | PASS (onyx-1) |
| E13 | Wrong chain, signer or changed plan | PASS (unit) |
| E14 | Replay and duplicate submission | PASS (real Adena + browser double) |
| E15 | Actual native transfer + independent app call | PASS (onyx-1) |
| E16 | Flagship independent financial composition | PARTIAL |
| E17 | Deliberate failure after earlier mutation | PASS (onyx-1) |
| E18 | Corrected outcome | PASS (onyx-1) |
| E19 | Non-trading use case | PASS (onyx-1) |
| E20 | Recipe publish, import and reuse | PASS (onyx-1) |
| E21 | SDK and CLI reproduce same recipe | PASS (onyx-1 CLI, no frontend) |
| E22 | Public verification | PASS (onyx-1) |
| E23 | Receipts not manufactured | PASS (UI + unit) |
| E24 | Baseline comparisons | PASS (onyx-1, single run) |
| E25 | Negative tests | PASS (unit) |
| U01 | Guest home/discover/app/receipt | PASS (onyx-1 browser) |
| U02 | Address-only and wallet contexts | PASS (browser) |
| U03 | Shared workspace | PASS (unit+chromium) |
| U04 | Mobile 320/390/430 widths | PASS (local build, chromium) |
| U05 | Tablet 768/820/1024 portrait/landscape | PASS (local build, chromium) |
| U06 | Desktop 1280/1440+ | PASS (local build, chromium) |
| U07 | Light/dark and accessibility | PASS (local build, chromium) |
| U08 | Mobile wallet capability/handoff | PARTIAL |
| U09 | Compose/review/receipt UX | PASS (browser, not physical device) |
| U10 | Public app detail/publisher/developer pages | PASS (onyx-1 browser) |
| U11 | Offline and RPC interruption | PASS (chromium) |
| U12 | No inert/dead controls | PASS (heuristic, chromium) |
| S01 | Secrets and custody | PASS |
| S02 | Secure transport | PASS (unit) |
| S03 | Security tests | PARTIAL |
| S04 | CI | PASS |
| S05 | Free-tier design | PASS |
| R01 | Onyx deployment activation | PASS (onyx-1) |
| R02 | Mainnet deployment | PENDING (mainnet phase) |
| R03 | Mainnet actual execution | PENDING (mainnet phase) |
| R04 | Mainnet release | PENDING (mainnet phase) |
| R05 | Independent proof | PENDING (mainnet phase) |
| R06 | Documentation and demo | PASS (owner-only steps labelled) |
| R07 | Honest competitive evidence | PASS (bounded) |
| R08 | Final owner blockers | PARTIAL |
