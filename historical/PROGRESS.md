# Acceptance status

Acceptance inventory. PASS entries specify their local scope; partial work is recorded without claiming full acceptance. See evidence/spike.md.

| ID | Requirement | Status | Evidence / next action |
|---|---|---|---|
| F01 | Pinned compatible Gno toolchain and endpoint versions | NOT RUN | Partial: Onyx and mainnet status plus published upgrade ledgers captured; live node application version not reported. evidence/spike.md |
| F02 | Local multi-message execution across two realms | PASS | Local dev chain only: independent Dokimi and WUGNOT transaction, state observations and signed messages in evidence/dokimi-local/ |
| F03 | Terminating final assertion fails | PASS | Local-only: evidence/local-failure.txt and evidence/spike.md; remote chains remain untested |
| F04 | Repeat F02/F03 on Onyx | BLOCKED | BLOCKED: owner confirmed an owner-held gnokey and a public Onyx node returned 300 GNOT; freshness must be rechecked. Guard is active on Onyx; cross-app success and rollback execution, reviewed adapters and receipts remain unverified. evidence/spike.md |
| F05 | Read-only guard observes state changed in preceding message | PASS | Local-only typed fixture getter: evidence/local-success.txt; network behavior remains untested |
| F06 | Direct-user and intermediary caller context differentiated | PASS | Local fixtures only: scripts/verify-local.sh and evidence/local-reproduction.txt; target realm tests outstanding |
| F07 | Actual send envelope and native bank transaction schema | NOT RUN | Partial: local native bank send and WUGNOT attached-funds tests; public-chain send envelope unverified. evidence/spike.md |
| F08 | Adena mixed multi-message support | NOT RUN | Establish reproducible evidence |
| F09 | Real independent realm imports and getter interfaces | NOT RUN | Partial: Onyx WUGNOT and Dokimi qfuncs/source observations and local imported getters; package activation and public writes unverified. evidence/spike.md |
| F10 | Mainnet transaction and deployment cost budget | NOT RUN | Partial: measured local 25,000 ugnot fee and storage on WUGNOT test; public costs unverified. evidence/local-wugnot-test.txt |
| F11 | Public RPC availability and simulation support | NOT RUN | Partial: Onyx browser GET, qfile and signed guard simulation succeeded. POST reliability and broader schemas unverified. evidence/spike.md |
| C01 | Registry publisher identity bound to runtime caller | PASS | Local registry only. scripts/verify-registry-local.sh, Actions 49344278646 verifies publisher identity, duplicate rejection, immutable digest, owner deprecation and fork provenance. Two disposable signers published identical payloads, only one accepted by the host. See evidence/dev-manifest-signers.txt. |
| C02 | Immutable version/digest, duplicate version rejection | PASS | Local registry only. scripts/verify-registry-local.sh, Actions 49344278646 verifies publisher identity, duplicate rejection, immutable digest, owner deprecation and fork provenance. |
| C03 | Bounded lists and input/storage caps | PASS | Native list, name, quota, total and 8192/8193-byte payload boundaries. contracts/registry/registry_test.gno and evidence/native-registry-check.txt. No Sybil resistance claimed. |
| C04 | Source/Gnoweb registry discoverable | NOT RUN | Establish reproducible evidence |
| C05 | Guard is noncustodial and read-only | NOT RUN | Partial: guard active on Onyx with matching source; full independent audit and production assurance remain outstanding. evidence/onyx-active-outcomes-gpas.html |
| C06 | Native and supported token balance guards | NOT RUN | Partial: local native and WUGNOT assertions with WUGNOT rollback; public-chain tests unverified. evidence/local-wugnot-test.txt |
| C07 | Supported allowance and non-financial assertions | NOT RUN | Partial: WUGNOT allowance getter candidate and local Dokimi assertion composition demonstrated; public execution and full coverage remain outstanding. evidence/local-dokimi-test.txt |
| C08 | Deadline and stale precondition guards | NOT RUN | Partial: expired height test and initial balance guard on local chain; full coverage and deployment outstanding. evidence/local-wugnot-test.txt |
| C09 | Contract auth and storage abuse | NOT RUN | Establish reproducible evidence |
| C10 | No stateful snapshot replay or unbounded mutation | NOT RUN | Establish reproducible evidence |
| D01 | Enumerate supported active package inventory | NOT RUN | Discovery bounded by 10,000 and RPC response size. No complete activation census. |
| D02 | Group projects without equating package count with apps | NOT RUN | Establish reproducible evidence |
| D03 | Deployed vs inert/unknown/missing | NOT RUN | Establish reproducible evidence |
| D04 | Search apps, actions, categories and recipes | NOT RUN | Path search and category filtering implemented. Action and recipe search missing. |
| D05 | Import unfamiliar deployed realm | NOT RUN | Live Onyx demo/profile import without static binding in scripts/interface-live.mjs. Judge-selected path pending. |
| D06 | Native Render content | NOT RUN | Live WUGNOT render and mocked arbitrary realm views. See scripts/browser-live.mjs and scripts/e2e.mjs. |
| D07 | Typed generic forms | NOT RUN | Generated typed validation in src/Interface.tsx. Onyx profile test and packages/core/interface.test.ts. Arbitrary enum metadata unavailable. |
| D08 | Unsupported exported function | PASS | Onyx SetIntField explicitly inspect-only in evidence/profile-import-390.png. No arbitrary calls. scripts/interface-live.mjs. |
| D09 | Genuine reviewed interactive app | NOT RUN | Establish reproducible evidence |
| D10 | Declarative manifest schema validation | NOT RUN | Partial: strict field validation and size limits; duplicate JSON keys and full schema coverage outstanding. packages/core/contracts.ts |
| D11 | Host safe rendering | NOT RUN | Establish reproducible evidence |
| D12 | Rich app rendering | NOT RUN | Local manifest opens live review in evidence/public-interface.txt. Independent publisher pending. |
| D13 | Manifest actions share host review and wallet | NOT RUN | Establish reproducible evidence |
| D14 | Install/uninstall app and version | NOT RUN | Local version install and removal tested in scripts/e2e.mjs. Independent published versions pending. |
| D15 | Publisher wizard validates live contract | NOT RUN | Studio exports manifests. Publication checks require active registry. |
| D16 | Publish independent integration without host redeploy | NOT RUN | Two local test signers in evidence/dev-manifest-signers.txt. External publisher and live registry still required. |
| D17 | Fork and deprecate | NOT RUN | Local registry only. scripts/verify-registry-local.sh, Actions 49344278646 verifies publisher identity, duplicate rejection, immutable digest, owner deprecation and fork provenance. Version history UI pending. |
| D18 | Curation and provenance | NOT RUN | Establish reproducible evidence |
| D19 | Open integration SDK | NOT RUN | Source SDK packages/core/index.ts, SDK.md. Independent publication and recipe reproduction pending. |
| D20 | Availability classification | NOT RUN | Establish reproducible evidence |
| E01 | Outcome-first supported team payment | NOT RUN | Native wrap plus up to four recipients and retained reserve in src/Composer.tsx. No GnoSwap conversion or approval path. |
| E02 | Visual manual composition | NOT RUN | Bounded add, remove and reorder of native recipients. Arbitrary supported action ordering pending. |
| E03 | Deterministic planner | NOT RUN | Establish reproducible evidence |
| E04 | Exact integer accounting | NOT RUN | BigInt balance and cap tests in packages/core/onyx.test.ts. Public settlement untested. |
| E05 | Plan bounds and dependency checks | NOT RUN | Establish reproducible evidence |
| E06 | Atomic and procedure labels | NOT RUN | Establish reproducible evidence |
| E07 | Actual baseline and final conditions | NOT RUN | Establish reproducible evidence |
| E08 | Compiler canonical plan identity | NOT RUN | Establish reproducible evidence |
| E09 | Transaction review | NOT RUN | Live unsigned mobile review in evidence/public-review-390.png. Wallet authorization pending. |
| E10 | Hard failure and unknown handling | NOT RUN | Establish reproducible evidence |
| E11 | Simulation provenance | NOT RUN | Establish reproducible evidence |
| E12 | Signed-message preservation | NOT RUN | Establish reproducible evidence |
| E13 | Wrong chain, signer or changed plan | NOT RUN | Establish reproducible evidence |
| E14 | Replay and duplicate submission | NOT RUN | Establish reproducible evidence |
| E15 | Actual native transfer + independent app call | PASS | Local dev chain only: WUGNOT deposit plus native send; signed messages, result and state in evidence/wugnot-local/composition-success-* |
| E16 | Flagship independent financial composition | NOT RUN | Establish reproducible evidence |
| E17 | Deliberate failure after earlier mutation | NOT RUN | Establish reproducible evidence |
| E18 | Corrected outcome | NOT RUN | Establish reproducible evidence |
| E19 | Non-trading use case | NOT RUN | Browser compiler signed on dev, evidence/local-compiled-workflows.txt and live fixed Onyx Count getter. Guard activation and public composition pending. |
| E20 | Recipe publish, import and reuse | NOT RUN | Establish reproducible evidence |
| E21 | SDK and CLI reproduce same recipe | NOT RUN | Establish reproducible evidence |
| E22 | Public verification | NOT RUN | Guard only. make verify-onyx checks public signature, transaction hash, exact fields, result and source. No outcome receipt yet. |
| E23 | Receipts not manufactured | NOT RUN | Establish reproducible evidence |
| E24 | Baseline comparisons | NOT RUN | Establish reproducible evidence |
| E25 | Negative tests | NOT RUN | Establish reproducible evidence |
| U01 | Guest home/discover/app/receipt | NOT RUN | Establish reproducible evidence |
| U02 | Address-only and wallet contexts | NOT RUN | Partial: checksum-validated public address lookup and balance privacy; wallet and signer mismatch flows outstanding. src/AccountPanel.tsx |
| U03 | Shared workspace | NOT RUN | Establish reproducible evidence |
| U04 | Mobile 320/390/430 widths | NOT RUN | Establish reproducible evidence |
| U05 | Tablet 768/820/1024 portrait/landscape | NOT RUN | Establish reproducible evidence |
| U06 | Desktop 1280/1440+ | NOT RUN | Establish reproducible evidence |
| U07 | Light/dark and accessibility | NOT RUN | Establish reproducible evidence |
| U08 | Mobile wallet capability/handoff | NOT RUN | Establish reproducible evidence |
| U09 | Compose/review/receipt UX | NOT RUN | Establish reproducible evidence |
| U10 | Public app detail/publisher/developer pages | NOT RUN | Establish reproducible evidence |
| U11 | Offline and RPC interruption | NOT RUN | Public offline draft restoration passed in evidence/public-review.txt. Full interruption and recovery coverage pending. |
| U12 | No inert/dead controls | NOT RUN | Establish reproducible evidence |
| S01 | Secrets and custody | NOT RUN | Owner confirms gnokey control and offline backup; disposable local test keys are isolated. Full secret and custody review remains outstanding; SIGNING.md. |
| S02 | Secure transport | NOT RUN | Establish reproducible evidence |
| S03 | Security tests | NOT RUN | Establish reproducible evidence |
| S04 | CI | NOT RUN | Actions 49344278646 and 49345111020 passed. Verify latest release commit. |
| S05 | Free-tier design | NOT RUN | Establish reproducible evidence |
| R01 | Onyx deployment activation | BLOCKED | Outcomes guard passed GPAS and is active with matching source; registry, Dokimi guard and complete application deployment remain outstanding. evidence/onyx-active-outcomes-gpas.html |
| R02 | Mainnet deployment | BLOCKED | Same funded signer, explicit owner spending approval, reviewed code and active deployment required. SIGNING.md |
| R03 | Mainnet actual execution | BLOCKED | Active deployment, authorized funded signer, validated wallet transport and independent receipts are missing. |
| R04 | Mainnet release | BLOCKED | Baseline product, security, activation, funding and execution gates are incomplete. |
| R05 | Independent proof | NOT RUN | Establish reproducible evidence |
| R06 | Documentation and demo | NOT RUN | SCREENING.md draft. Public walkthrough recorded from 714b32c. Release submission pending. |
| R07 | Honest competitive evidence | PASS | INTEGRATIONS.md compares inspected sources, live browser import and local signed rollback with separate scopes. |
| R08 | Final owner blockers | NOT RUN | Establish reproducible evidence |
