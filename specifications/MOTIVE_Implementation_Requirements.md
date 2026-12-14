# MOTIVE | Implementation and release acceptance
13 December 2026 | Binding acceptance matrix. Every item starts NOT RUN. PASS requires linked reproducible evidence, not a screenshot of code or assertion from the builder. BLOCKED is explicit with owner/action; do not silently remove requirements. Targets are not achieved metrics.

## 0. Release method
Maintain `PROGRESS.md` with ID, status (NOT RUN / PASS / FAIL / BLOCKED / DEFERRED), evidence path, commit, chain, actual output, limit and next action. DEFERRED applies only to stretch scope; incomplete baseline gates remain blockers. Run unit tests, real Gno VM/filetests and real local chain transactions, isolated Onyx, actual browser wallet and approved mainnet. A mocked wallet browser test proves UI only. Use a separately configured test build with broadcast denylist/allowlist and no mainnet keys. No automatic mainnet spend; obtain owner consent. Record exact network chain ID and source fingerprint. No fabricated proof. Do not use test counts as an isolated quality target.

## 1. Feasibility and contracts (P0)
| ID | Acceptance requirement | Pass evidence |
|---|---|---|
| F01 | Pinned compatible Gno toolchain and endpoint versions | Actual status queries, build versions, commit, reproducible setup. |
| F02 | Local multi-message execution across two realms | Decode one transaction, success result and verified both state changes. |
| F03 | Terminating final assertion fails | Actual local VM transaction fails, first state change absent, fee/sequence separately checked. |
| F04 | Repeat F02/F03 on Onyx | Actual hashes, state observations before/after, isolated accounts, source hashes. |
| F05 | Read-only guard observes state changed in preceding message | Runtime proof, not qeval-only test. |
| F06 | Direct-user and intermediary caller context differentiated | Positive and negative tests, no bypass of target realm authorization. |
| F07 | Actual send envelope and native bank transaction schema | Value, denom, caller, target, balances; no excess sent funds. |
| F08 | Adena mixed multi-message support | Actual wallet sign/broadcast, decoded message ordering and gas units; report unsupported modes. |
| F09 | Real independent realm imports and getter interfaces | Confirm active paths and actual signatures/source on selected chain. |
| F10 | Mainnet transaction and deployment cost budget | Actual gas/storage estimates, measured Onyx cost, owner-approved caps. |
| F11 | Public RPC availability and simulation support | Tested CORS, chain id, error shape, qpaths/qfuncs/qrender, qfile and bounded read methods; no invented responses. |
| C01 | Registry publisher identity bound to runtime caller | Unauthorized publish/deprecate rejected; spoofed publisher data rejected. |
| C02 | Immutable version/digest, duplicate version rejection | Publish v1/v2, v1 unchanged, fork references valid, cross-owner attempt rejected. |
| C03 | Bounded lists and input/storage caps | Pagination, malformed key, max inputs and oversized payload tests. |
| C04 | Source/Gnoweb registry discoverable | Actual Render list/detail and decoded published digest, payload independently retrievable. |
| C05 | Guard is noncustodial and read-only | Code audit, no arbitrary executor/callback, balance conservation tests. |
| C06 | Native and supported token balance guards | Pass exact/floor tests, wrong token/address/denom and overflow rejected. |
| C07 | Supported allowance and non-financial assertions | Real typed getters, failure aborts transaction; no unsupported predicate marketed as enforced. |
| C08 | Deadline and stale precondition guards | Chain time/height and changed baseline tests; verify failures rollback. |
| C09 | Contract auth and storage abuse | Invalid params, excessive list/strings, unexpected sent coins, repeat tests. |
| C10 | No stateful snapshot replay or unbounded mutation | Starting-value binding and exact ordered checks; adversarial plan replay/cross-chain tests. |

## 2. Discovery, mini-app runtime and publisher ecosystem
| ID | Acceptance requirement | Pass evidence |
|---|---|---|
| D01 | Enumerate supported active package inventory | Raw source and timestamp; bounded pagination, explicit incomplete results. |
| D02 | Group projects without equating package count with apps | Dedupe test and source attribution, network-specific counts. |
| D03 | Deployed vs inert/unknown/missing | GPAS/package metadata and failed read cases; never infer activation from archive. |
| D04 | Search apps, actions, categories and recipes | Functional filtering and accessible results on all viewports. |
| D05 | Import unfamiliar deployed realm | Judge-selected compatible path not present in static integration list, same discovery/renderer pipeline. |
| D06 | Native Render content | Public live content displayed inside MOTIVE with original attribution and explicit external links. |
| D07 | Typed generic forms | Actual qfuncs parameters, required/enum/bool/int/address validation, runtime context omitted; no guessed arguments. |
| D08 | Unsupported exported function | Display why unavailable; no generic write based only on function signature. |
| D09 | Genuine reviewed interactive app | Read and authorized write to independent contract; refreshed actual state. |
| D10 | Declarative manifest schema validation | Strict unknown fields, duplicate keys, malformed types, bad refs and size/depth checks. |
| D11 | Host safe rendering | XSS, Markdown unsafe links, HTML, CSS injection, remote JS, malicious images, script URLs blocked. |
| D12 | Rich app rendering | Same host components render a developer-authored manifest without editing host code. |
| D13 | Manifest actions share host review and wallet | No embedded wallet object, secret, broad grant, app-controlled direct broadcast. |
| D14 | Install/uninstall app and version | Save/favorite locally, removal preserves on-chain assets; refresh and offline clear state. |
| D15 | Publisher wizard validates live contract | Source/version mismatch, invalid argument/type, inactive realm, unsupported write rejected. |
| D16 | Publish independent integration without host redeploy | Actual registry tx, second publisher account, host consumes new manifest dynamically, distinct from hardcoded app. |
| D17 | Fork and deprecate | Immutable original, new digest and parent, version display and history. |
| D18 | Curation and provenance | Listing vs verified active vs reviewed write separated; no fake endorsement, reviews, users or logos. |
| D19 | Open integration SDK | Independent consumer imports documented schema, verifies digest, loads actual app; no private host API. |
| D20 | Availability classification | Distinct projects, raw realms, active, readable, tested write, rich, composable counts per chain. |

## 3. Planner, execution and independent verification
| ID | Acceptance requirement | Pass evidence |
|---|---|---|
| E01 | Outcome-first supported team payment | Form takes recipients, amounts, max conversion principal, retained reserve and approval policy. |
| E02 | Visual manual composition | Add/reorder/delete typed actions, dependency checks and condition cards. |
| E03 | Deterministic planner | Same versioned inputs/observations produce same canonical plan; bounded alternatives; no valid route shown when unsatisfiable. |
| E04 | Exact integer accounting | Base units, verified decimals, asset IDs, rounding, overflow, exact amounts; no ticker matching. |
| E05 | Plan bounds and dependency checks | Gas/bytes/message count, direct vs MsgRun semantics, no guessed outputs or unsafe arbitrary code. |
| E06 | Atomic and procedure labels | Single transaction only marked atomic; cross-transaction operation clearly separate, no rollback promise. |
| E07 | Actual baseline and final conditions | Start/finish guards bind recipient deltas, reserve, token allowance, expiry and supported state; test concurrent/stale changes. |
| E08 | Compiler canonical plan identity | Cross-language digest vectors, network, signer, version, ordered message content and fee policy. |
| E09 | Transaction review | Exact recipients, assets, ordered calls, principal, fees/storage, approval scope and enforcement tier displayed. |
| E10 | Hard failure and unknown handling | Unsupported or stale required assertion blocks protected mode, no UI override. |
| E11 | Simulation provenance | Supported preflight result/height and limitations; unavailable correctly labeled, never a receipt. |
| E12 | Signed-message preservation | Sign-only compare exact bytes before broadcast if supported; otherwise disclose wallet trust and verify actual post-broadcast fields. |
| E13 | Wrong chain, signer or changed plan | Invalidate review, force fresh authorization, reject mismatched transport. |
| E14 | Replay and duplicate submission | In-flight lock, persisted attempt, reload, cancellation, lost wallet response, unknown result no automatic retry. |
| E15 | Actual native transfer + independent app call | Successful real local/Onyx composed transaction and decoded state; own fixtures alone insufficient. |
| E16 | Flagship independent financial composition | WUGNOT/GnoSwap and actual recipient/allowance assertions where supported, live quote and actual fees; alternative disclosed. |
| E17 | Deliberate failure after earlier mutation | Failed actual tx, earlier app state unchanged, fee/sequence treatment, compare equivalent sequential baseline. |
| E18 | Corrected outcome | Confirmed exact tx and assertions; independently verify observed state or explicitly unavailable delta. |
| E19 | Non-trading use case | Real independent app interaction and protected composition where supported; distinct domain and same engine. |
| E20 | Recipe publish, import and reuse | Version-pinned actual registry entry; new inputs, plan rebuilt, fresh signing. |
| E21 | SDK and CLI reproduce same recipe | Independent client execution with no frontend dependency; compatible plan semantics and actual receipt. |
| E22 | Public verification | Guest paste real hash, fetch exact chain, decode messages and guard outcome; mismatched/unrelated hash rejected. |
| E23 | Receipts not manufactured | Separate pending, confirmed, failed, unknown, mismatch, simulation; no false asset deltas. |
| E24 | Baseline comparisons | Sequential vs atomic equivalent operations, real approval counts, measured fees, storage and state results. |
| E25 | Negative tests | Wrong recipient/token, changed version, allowance excess, appended/reordered messages, wrong fee, expired plan, unsupported context, malicious manifest. |

## 4. Responsive UI, security and operational release
| ID | Acceptance requirement | Pass evidence |
|---|---|---|
| U01 | Guest home/discover/app/receipt | All browse without login; real data and empty/error states. |
| U02 | Address-only and wallet contexts | No auth implied for pasted address, signer mismatch prevented, balance privacy, reset on network change. |
| U03 | Shared workspace | Favorites, recent apps, saved recipe drafts, supported assets and observed permissions, export/import. |
| U04 | Mobile 320/390/430 widths | No clipping, labeled dock and usable all steps; iOS Safari and Android Chrome if available. |
| U05 | Tablet 768/820/1024 portrait/landscape | Intentional split view, touch reachability, no phone-only enlargement. |
| U06 | Desktop 1280/1440+ | Persistent nav, structured columns, review side panel, keyboard navigation. |
| U07 | Light/dark and accessibility | AA target contrast, keyboard focus, semantic labels, text-only status, zoom/reduced motion, no hidden content. |
| U08 | Mobile wallet capability/handoff | Tested same-device adapter if supported; otherwise actual secure unsigned handoff, desktop review and hash return verification. |
| U09 | Compose/review/receipt UX | ASSAY-inspired clear verdicts and steps, TALLY-inspired responsive hierarchy; no copied branding. |
| U10 | Public app detail/publisher/developer pages | Original attribution, source, availability, version and working actions, safe links. |
| U11 | Offline and RPC interruption | Cached read labels, drafts survive, no offline broadcast or cached fake confirmed receipt. |
| U12 | No inert/dead controls | Every action works or has visible reason; browser back, deep links and refresh. |
| S01 | Secrets and custody | No seeds in repo/frontend/env/logs, no hosted signer, isolated test wallets. |
| S02 | Secure transport | RPC allowlist, network verification, CSP, bounded input/response/time, no arbitrary proxy. |
| S03 | Security tests | Malicious manifest, stale state, malformed RPC, untrusted handoff, wrong chain, bad hash, replay. |
| S04 | CI | Lint, types, unit, Gno tests and E2E; test build cannot broadcast mainnet. |
| S05 | Free-tier design | Static hosting, no mandatory API keys, documented costs, no paid overage. |
| R01 | Onyx deployment activation | Real tx, correct package state/GPAS, source digest, explorer/Gnoweb, same deployer retained. |
| R02 | Mainnet deployment | Owner-approved legitimate funds, chain ID and actual active source verified; conditional organizer funding. |
| R03 | Mainnet actual execution | Real verified protected multi-app tx, not just registry package or simulation; small amounts. |
| R04 | Mainnet release | Production defaults to gnoland-1, validated write paths enabled, separate test build, real mobile handoff. |
| R05 | Independent proof | Mainnet decoded messages, real receipt, package manifest, reproduction guide. |
| R06 | Documentation and demo | Public repo, real links, 3-minute narrative, screenshots, limitations, attribution and license. |
| R07 | Honest competitive evidence | Compare Memba external links vs actual native import; RealmFlow sequential vs actual rollback; no broad first claim. |
| R08 | Final owner blockers | Explicit actual funding, GPAS, wallet and device access, authorization, official submission and unresolved release gates. |

## 5. Stretch acceptance (not a substitute for baseline)
Aim for 20–30 tested interactive realms, 5–8 rich independent applications and 3 distinct protected workflows after baseline. More categories improve value only if actual integrations work. Add richer social, governance, game, commerce and security manifests from genuinely available independent realms. No clone of Memba's 22 apps; compatibility with Memba realms is optional and conditional on authorization/interfaces. No fabricated user counts or endorsements. Report exact attained coverage, including failure and unknown denominators. If mainnet funding or wallet capability blocks release, explain precisely and do not claim complete submission. No mass transfer of funds or unapproved stress tests.
