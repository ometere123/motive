# MOTIVE fresh release acceptance ledger

Fresh repository and deployment identity; no acceptance status from the prior release transfers automatically. All 91 original IDs are retained. The previous ledger is in `historical/PROGRESS.md` (source snapshot counts: {'NOT RUN': 76, 'PASS': 10, 'BLOCKED': 5}). Re-run relevant tests and attach exact commit, network, result, reproducible command and evidence path. Local PASS does not imply public PASS. BLOCKED must name actual dependency and owner/action. Baseline cannot be deferred.

| ID | Requirement | Fresh status | Evidence / next action |
|---|---|---|---|
| F01 | Pinned compatible Gno toolchain and endpoint versions | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| F02 | Local multi-message execution across two realms | PASS (local + onyx-1) | Multi-message across independent realms on Onyx: evidence/onyx/README.md (Dokimi+WUGNOT). |
| F03 | Terminating final assertion fails | PASS (local + onyx-1) | Final assertion failure rolled back earlier mutations on Onyx (registry, native sends, Dokimi+WUGNOT); corrected txs committed. Fee: failing tx charged gas fee; sequences in receipts. |
| F04 | Repeat F02/F03 on Onyx | PASS (onyx-1) | evidence/onyx/README.md: failing final assertion rolled back an earlier registry mutation (block 1862982), corrected tx committed. Commit recorded in git log. |
| F05 | Read-only guard observes state changed in preceding message | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| F06 | Direct-user and intermediary caller context differentiated | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| F07 | Actual send envelope and native bank transaction schema | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| F08 | Adena mixed multi-message support | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| F09 | Real independent realm imports and getter interfaces | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| F10 | Mainnet transaction and deployment cost budget | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| F11 | Public RPC availability and simulation support | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| C01 | Registry publisher identity bound to runtime caller | PASS (onyx-1) | Publication by key motive-demo-publisher is recorded under that caller address (registry.Get on Onyx); evidence/onyx/README.md |
| C02 | Immutable version/digest, duplicate version rejection | PASS (onyx-1) | Failed attempt reverted, v1 then committed once; registry enforces version=latest+1 and digest match (native tests + Onyx). |
| C03 | Bounded lists and input/storage caps | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| C04 | Source/Gnoweb registry discoverable | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| C05 | Guard is noncustodial and read-only | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| C06 | Native and supported token balance guards | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| C07 | Supported allowance and non-financial assertions | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| C08 | Deadline and stale precondition guards | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| C09 | Contract auth and storage abuse | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| C10 | No stateful snapshot replay or unbounded mutation | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| D01 | Enumerate supported active package inventory | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| D02 | Group projects without equating package count with apps | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| D03 | Deployed vs inert/unknown/missing | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| D04 | Search apps, actions, categories and recipes | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| D05 | Import unfamiliar deployed realm | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| D06 | Native Render content | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| D07 | Typed generic forms | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| D08 | Unsupported exported function | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| D09 | Genuine reviewed interactive app | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| D10 | Declarative manifest schema validation | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| D11 | Host safe rendering | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| D12 | Rich app rendering | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| D13 | Manifest actions share host review and wallet | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| D14 | Install/uninstall app and version | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| D15 | Publisher wizard validates live contract | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| D16 | Publish independent integration without host redeploy | PASS (onyx-1) | Independent account published canonical v2; built host lists it live from the on-chain registry and reads it without redeploy: `node scripts/e2e-registry-live.mjs` (public network + local build), evidence/onyx/registry-app-live.png. |
| D17 | Fork and deprecate | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| D18 | Curation and provenance | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| D19 | Open integration SDK | NOT RUN | Partial: @motive-gno/schema/@motive-gno/sdk published; create-app scaffold validates and prints the registry digest in a clean install. Loading a live published app is not demonstrated. |
| D20 | Availability classification | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E01 | Outcome-first supported team payment | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E02 | Visual manual composition | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E03 | Deterministic planner | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E04 | Exact integer accounting | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E05 | Plan bounds and dependency checks | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E06 | Atomic and procedure labels | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E07 | Actual baseline and final conditions | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E08 | Compiler canonical plan identity | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E09 | Transaction review | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E10 | Hard failure and unknown handling | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E11 | Simulation provenance | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E12 | Signed-message preservation | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E13 | Wrong chain, signer or changed plan | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E14 | Replay and duplicate submission | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E15 | Actual native transfer + independent app call | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E16 | Flagship independent financial composition | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E17 | Deliberate failure after earlier mutation | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E18 | Corrected outcome | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E19 | Non-trading use case | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E20 | Recipe publish, import and reuse | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E21 | SDK and CLI reproduce same recipe | NOT RUN | Partial: SDK and CLI share one engine (packages/sdk, packages/cli); published to npm and clean-install tested (evidence/fresh/npm-registry-clean-install-2026-12-14.log). No public receipt exists to reproduce yet. |
| E22 | Public verification | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E23 | Receipts not manufactured | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E24 | Baseline comparisons | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| E25 | Negative tests | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| U01 | Guest home/discover/app/receipt | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| U02 | Address-only and wallet contexts | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| U03 | Shared workspace | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| U04 | Mobile 320/390/430 widths | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| U05 | Tablet 768/820/1024 portrait/landscape | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| U06 | Desktop 1280/1440+ | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| U07 | Light/dark and accessibility | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| U08 | Mobile wallet capability/handoff | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| U09 | Compose/review/receipt UX | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| U10 | Public app detail/publisher/developer pages | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| U11 | Offline and RPC interruption | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| U12 | No inert/dead controls | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| S01 | Secrets and custody | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| S02 | Secure transport | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| S03 | Security tests | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| S04 | CI | NOT RUN | Partial: CI rewritten for free ubuntu-latest runners; npm run verify works without Actions. No CI run at a released commit yet. |
| S05 | Free-tier design | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| R01 | Onyx deployment activation | PASS (onyx-1) | Three packages deployed from deployer g1yu7fn0…n6er; GPAS passed; qfile source SHA-256 equals bundle (`node scripts/verify-onyx.mjs`); receipts in evidence/onyx/receipts. |
| R02 | Mainnet deployment | BLOCKED | Mainnet requires explicit owner consent and legitimate funds; none authorized. |
| R03 | Mainnet actual execution | BLOCKED | Blocked on R02. |
| R04 | Mainnet release | BLOCKED | Blocked on R02. |
| R05 | Independent proof | BLOCKED | Blocked on R02. |
| R06 | Documentation and demo | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| R07 | Honest competitive evidence | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
| R08 | Final owner blockers | NOT RUN | Prior evidence: historical/PROGRESS.md. Verify on fresh release. |
