# MOTIVE
## Product & engineering specification | Locked build target
**13 December 2026 | Gnome Tavern Hackathon | Gno.land mainnet**

**One ecosystem. One workspace. Make independent applications work together.**

MOTIVE is an open, Gno-native application platform with a shared mini-app runtime and outcome-protected transaction engine. It provides one consumer interface to discover, use, compose and publish applications while retaining their independent contracts, rules, attribution and ownership. MOTIVE is not a clone of Memba OS, a collection of external links, an exchange, a wallet provider or a claim that all 500+ hackathon entries already work.

**Release mandate:** ship a real transactional mainnet product. Onyx is the development and screening network; local execution is for engineering proof. A simulation is not a completed transaction. Mainnet deployments and actual application calls must be independently verified. Preserve zero mandatory personal spending; mainnet funding is conditional. No fabricated transaction, integration, adoption or performance evidence.

**Handoff order:** read this specification, Technical_Handover, Integration_and_Evidence, Design_and_UX, Implementation_Requirements, and Master_Builder_Prompt. The Markdown is the editable source of this PDF. All specifications are planned requirements, not completed work.

---
## 01 / Problem, solution and niche
The user faces fragmentation: numerous independent applications, inconsistent interfaces and repeated signing, little understanding of dependencies, and no consumer-friendly way to combine the operations into a protected outcome. Discovery alone cannot solve this. A user can find five apps and still be forced to coordinate their state and transactions manually. Sequential operations can partially complete even when the overall objective fails.

MOTIVE turns deployed Gno applications into usable modules in a common workspace. It discovers real realms, renders native content, generates bounded typed action interfaces, supports richer developer-authored manifests, and compiles supported multi-app actions into reviewed transactions. It reports actual outcomes separately from simulations. Its distinctive feature is enforceable transaction-time assertions, not a prettier app directory or a promise of universal safety.

**Niche:** developer tooling / ecosystem infrastructure, specifically an open mini-app runtime and composable execution layer. Consumer super-app is the delivery experience. All categories (finance, gaming, community, work, governance, commerce, security, development) are discovery views of the same platform, not new proprietary vertical products.

**Success definition:** a real user can find an unfamiliar app, use it without switching interfaces, save it, review a protected multi-app outcome, sign a real transaction, verify the result and reuse the outcome. An external developer can contribute a manifest without a frontend redeploy. A second client can independently reproduce the recipe.

**Non-goals:** copying competitors, cloning GnoSwap, making a new coin, proprietary exchange, custodial wallet, unrestricted scripts, biometric identity, custom messaging network, arbitrary remote JavaScript, iframe farm, expensive hosted indexer, AI dependency or cross-chain solver. Do not claim first-of-kind broadly: Memba OS already exists.

---
## 02 / Product pillars and users
**Discover**: search application records, realms, categories, functions and recipes. Distinguish project from package/realm, publisher from deployment author, verified active deployment from inert/unknown, chain-specific state from marketing. Open original source, Gnoweb and website as explicit external destinations.

**Use**: native safe rendering, generic action forms, rich declarative mini-apps, supported wallet requests and actual transactions. Each application remains authoritative for its data, user roles and rules. Install means save a manifest/version locally, not download executable code. A user can uninstall or leave MOTIVE without losing on-chain assets.

**Compose**: specify desired outcome or manually assemble supported action cards; choose bounded inputs, permissions, fees and assertions; preview, authorize, reconcile. No automatic arbitrary route search or cross-realm call guessing.

**Create**: publish versioned application manifests and outcome recipes; inspect, fork, validate and share; integrate via open SDK and independent client. Listing is not a safety endorsement. Curate locally without censoring on-chain ownership. No compulsory platform fee beyond chain costs.

**Manage**: one workspace with saved apps, read-only address mode, connected wallet, account context, assets, supported positions, permissions and activity. Unavailable data is unknown, not zero. No platform custody, broad delegation, background transactions or mandatory account registration.

Actors: guest; wallet user; creator; publisher/integrator; reviewer; organization (authorized account, not a new multisig system); independent client. The host owns presentation and approval; the user owns signing; original realms own application state; the manifest registry owns only publication records. Each actor uses the same manifest, action and recipe formats.

---
## 03 / First visit and cross-device experience
Open the public URL directly into a useful workspace. A brief welcome explains the value and offers Explore apps, Open my workspace and Build an outcome. No forced wallet connection, promotional maze, mandatory email or token gate. Search by app name, goal or realm path. Show actual source/network status and last observation. Guests can explore render pages and compose drafts; address-only exploration is explicitly read-only.

Home: compact wallet/identity chip, network status, search, dominant outcome prompt, native GNOT and supported asset balances when known, pinned apps, recent activity and contextual next steps. Show useful categories and editorial selections with disclosed selection rules. No fabricated rankings, trending counts or logos. An empty wallet is a real empty state; an unavailable RPC is not.

**Mobile 320-599 CSS px:** app-like bottom navigation Home, Apps, Compose, Activity, Account; central Compose action, full-width forms, bottom sheets, comfortable 44-48 px touch targets, safe-area support, keyboard-safe review, back and deep-link restoration.

**Tablet 600-1023 px:** adaptive rail or bottom navigation according to available width; split app catalog/detail and composer/inspector in landscape; compact single-column in narrow portrait. No hidden functionality or forced desktop mode.

**Desktop 1024+ px:** persistent sidebar, global search and wallet header, two-column detail layouts, contextual inspector, keyboard shortcuts, accessible tables and independently scrollable panes. Same URLs, data model, operation engine and safety checks at every size.

Desktop signing: Adena after validated chain/account and transaction capability checks. Mobile/tablet: verify a supported same-device wallet before enabling its signing; otherwise export a bounded unsigned intent and hand off to an explicitly selected desktop signer, recompile/review there and return the actual transaction hash. This is cross-device signing, not native mobile wallet support. All non-signing workflows function on mobile; no claim of seamless mobile signing without real-device evidence.

---
## 04 / Discovery, classification and search
Index the available public Gno package paths per network via bounded documented queries and an optional cached snapshot. Read package metadata, distinguish active/inert/unknown using supported live metadata query (confirm exact deployed version), and confirm render/functions for active realms. Package archive presence is a discovery lead, not proof of activation. Separate public hackathon candidate projects from independently confirmed submissions and deployed applications.

Data model: projectId, name, publisher, source URL, canonical project URL, network, deployment paths, code/metadata fingerprint, provenance, observedAt, application category, integration capabilities, source license/attribution, status and evidence. Group realms by signed publisher manifest or explicitly reviewed project mapping; do not use namespace alone as identity. A project with five realms is one project, five realm paths.

Search local paged index by normalized name, category, action tags, path and publisher. Filter active mainnet, Onyx, all identified, renderable, interactive, rich mini-app, composable. Public app details show provenance, publisher links, original website, realm list, current status, supported interactions and limitations. Curator selection is separate from publisher claim and security review.

**Coverage target:** index all publicly discoverable and accessible deployed paths with pagination, limits and timestamps; distinguish raw paths, grouped projects, confirmed active realms, renderable, action-enabled, rich manifests and composable integrations. 500+ is an aspiration for ecosystem scale, not a minimum for genuine application execution and never an invented count. Use real snapshots, including failed/unavailable entries; no seed inflation. Test an unfamiliar realm that was not hardcoded into the UI.

---
## 05 / The universal application runtime
Four levels, individually labeled per network and per operation.

| Level | User-facing meaning |
|---|---|
| D0 Discoverable | Source/provenance/path; external destination explicitly labeled. No execution claim. |
| D1 Readable | Native Render output or validated read-only queries in the host. |
| D2 Interactive | Typed, reviewed direct actions with real wallet transaction authorization. |
| D3 Rich/composable | Declarative mini-app screens and/or independently validated action/assertion adapters. Distinguish rich from composable. |

Build a safe host-controlled component vocabulary: text, heading, list, key/value, table, numeric metric, tabs, form, read result, detail, action, condition and status. App manifests provide data, layout and action definitions; host components render all UI. Bind only typed fields from allowed read functions to declarative components. Bounded repetition, no eval, remote JS, arbitrary HTML, filesystem or wallet object access. Native Render Markdown is sanitized (no raw HTML/scripts, unsafe links or automatic remote assets). Parse supported GnoConnect transaction links into reviewable action drafts rather than execute links.

Use qfuncs/qdoc for function discovery and types; qfile/source hash for inspection and provenance. Explicitly omit runtime realm context parameters and reject unsupported types or unknown semantics. Exported does not imply writable, safe or callable; source inspection and review are required for write enablement. Generic unsupported functions are visible but disabled with explanation and original interface link. No claim to recreate game graphics, private server logic, NFT metadata or arbitrary protocol frontend.

App execution uses the shared wallet host, review component, policy checker and reconciliation. Manifest cannot specify arbitrary fee recipient, change network or bypass approval. Unsupported action paths cannot be escalated into a privileged adapter via manifest metadata.

---
## 06 / App page and everyday interactions
Open an app from search, favourites, a shared link or realm path. App header includes original publisher, network and evidence badge; show usable functions first, source and original interface in details. App-specific views share a stable layout: summary, data/content, available actions, activity and source. If disconnected, read public data. Prompt wallet only for private-account context or signing; preserve draft and focus after connect.

Example: open Dokimi (candidate) and view existing experimental criteria; use a validated Register form if its active deployment and exact interfaces pass tests. The user enters criteria, reviews immutable title/owner/metric and cost, then signs. Confirmation reads transaction result and actual registered record; show evidence unavailable if historical query cannot establish it. This is real usage of the original app, not MOTIVE's own experiment registry.

Example: open GnoSwap (candidate), view supported assets and pools and select conversion. The host uses the validated adapter; live route terms, minimum output or maximum input, deadline, approvals and fees are explicit. If current state, adapter or wallet cannot support the action, fail closed; expose the original app as external fallback, not native integration.

Example: open Mandate (candidate) to browse creator plans. Session-key subscription signing, permissions, cancellation and collector semantics are separate features; do not fabricate recurring charges or implement delegated keys within initial MOTIVE. If only read/ordinary calls pass, advertise only those.

Additional categories need truthful states. A game that requires a custom engine is D0/D1 until a suitable declarative action is validated. Browsing rules/leaderboards is not playing a game. A DAO view is not voting until real authorized vote works. Do not duplicate any of the apps' own data stores; all native actions target the original deployment.

---
## 07 / Flagship demo: protected team payment
A small community treasury holds native GNOT and needs to pay two contributors in different assets. It wants to retain a minimum balance and avoid leftover permissions. Separate transactions can leave the first payment and asset conversion committed even if the second payment or final condition fails. MOTIVE enables a coherent protected outcome, not a new payroll or financial platform.

Open Home > Pay my team recipe. Connect wallet. Enter recipient A native amount, recipient B GNS amount, maximum GNOT conversion budget, minimum remaining GNOT, deadline, permission cleanup choice. Use live account state; calculate exact base-unit integers. Example fixture only: 20 GNOT starting balance, A receives 2 GNOT, conversion cap 4 GNOT, B receives 10 GNS, reserve 12 GNOT before separate fee/deposit accounting. This is not a market quote; real demo amounts must use actual available liquidity and approved budget.

The compiler selects a bounded supported recipe: initial state assertions, native send, wrap GNOT, exact allowance, GnoSwap conversion, exact GNS transfer, cleanup, final state assertions. Direct multi-message calls are preferred for direct-user authorization. Only use real exact-output or exact-input routes with enforced bounds if verified; fixed transfer amount must be funded by conservative minimum output. Unspent wrapped assets and pre-existing balances are separately accounted for. Do not use unknown router calls or treat net balance as gross spend.

Review user goal, recipients, amounts, maximum asset debits, explicit fees/storage caps, exact message list/order and conditions, network and expiry. Sign on mainnet when funded, authorized and release gates pass. Show actual result and observed conditions. Failed condition reverts application message writes, not necessarily fees/sequence. Save/fork recipe for next month; no automatic scheduled payment or retained signing authority.

**Fallback:** if GnoSwap path fails due to interface, state, gas, liquidity or authorization, demonstrate native send + WUGNOT deposit/transfer/withdraw in a verified multi-realm transaction; then add another actual independent realm. Do not claim swap/payroll completed if fallback used. Preserve the protection mechanism and document blockers.

---
## 08 / Second proof: non-trading application composition
Demonstrate generality using independently developed apps whose real mainnet interfaces can be safely called with the same signer. Candidate pair: Dokimi experiment preregistration and another compatible public record or task realm (Gild if independently activated and available). Other candidates: WardScan, Slate, Dragonhearth, Coblyn, Mandate. These are investigation targets, not committed integrations. Read current code, source fingerprint, live status, writes, owner semantics and accessible assertions first. Do not depend on cooperation or private service credentials.

Example research workflow: create an experimental record with fixed success criteria and create/link a second compatible on-chain record or task under the same authorized user. Verify newly created IDs and owner/state where deterministic read interfaces allow it. If IDs are generated during calls, use supported typed MsgRun only if authorization semantics allow; otherwise use safe deterministic inputs/counters and explicit start/final checks. Never silently split the sequence and call it atomic.

If no two independent non-financial writes are safely composable, demonstrate a real write in one independent non-trading app plus an independent native transfer or compatible record and an actual postcondition, and label the precise scope. A single independent non-financial app interaction is also required apart from the flagship. Unknown or inert apps remain discovery-only. Do not alter existing users' records or publish misleading research; use clearly named demo accounts and harmless demo records.

**Dynamic import proof:** choose a realm not in the curated initial list. Enter its path, resolve actual live package status and exported functions, render data, validate a small supported action, produce a native form and call it if safe and funded. If it remains D1, show honest boundary and demonstrate D2/D3 on another validated app. Record exact counts and code provenance. The goal is extensibility, not a staged list of fake apps.

---
## 09 / Outcome composer and planner
The outcome is a canonical, versioned specification of intent, inputs, allowed actions, preconditions, postconditions, network and expiry. A user selects an outcome template or enters the creator studio. No natural-language AI is necessary. The deterministic planner selects among finite audited recipes/adapters, validates type compatibility, consumes known inputs and resolves bounded dependencies. Where no plan satisfies limits, return UNSUPPORTED/INFEASIBLE with reason. Never promise arbitrary intent solving.

Creator view: choose action cards, edit typed parameters, reorder by buttons and keyboard (drag optional), reference only earlier deterministically known outputs, add conditions, inspect execution path and validation errors. Phone uses a sequential step editor; desktop/tablet can use graph + inspector. A single canonical plan is rendered in all views. Plan variants may be compared by observable fees, spending bounds, permission scope and message count, not fabricated optimality.

Three execution modes must be visibly distinct: direct atomic multi-message, reviewed generated MsgRun where supported, and multi-transaction procedure. The last cannot receive an atomic protection label. For the hackathon, prioritize direct atomic mode. Generated scripts are deterministic templates, never user-supplied arbitrary code. Deny indirect calls where the target expects direct-user context.

Protection: explicit starting-state predicates, typed final predicates, fee budget, deadline, expected recipient delta, retained asset, exact allowance and ownership where real read interfaces exist. A final-state predicate must run in the actual transaction and fail by aborting if violated. Prove order and signer. A success receipt means checked conditions passed, not that all possible harms were ruled out. Non-enforceable conditions remain advisory and cannot be displayed as guaranteed.

---
## 10 / Publisher and recipe ecosystem
Publisher creates manifest using builder or SDK, chooses network and exact realm paths, declares reads/actions/components, supplies original project links, permissions, source fingerprint and version. Validate schema, types, bounds, live code and action semantics. A wallet signature/publishing transaction binds version to publisher account; not proof of ownership of another project's branding. Independent third-party adapters must identify themselves as such; verified publisher relationship needs documented evidence.

Publish immutable version in an on-chain registry, using compact bounded canonical bytes or digest plus durable retrievable source (choose and test budget-aware approach; never point only to an ephemeral server). Registry maps project/manifest identity, publisher, version, digest, previous version, status and bounded metadata. Any account may publish a valid record within caps and fees. Updates create versions; owner may deprecate current version, not erase history or replace prior content. No platform-controlled authority over original realms.

Recipe publishing follows the same version model. A recipe has typed parameters and approved adapter versions; never stores wallet keys, private notes or real recipients by default. Share URL includes chain, ID/version or digest; private parameter instances remain local unless user explicitly exports. Fork creates own identity and parent reference. Public recipes are untrusted until host validates each operation and user approves the exact execution. A revoked/deprecated version is visible with warning; old links do not silently execute new code.

Independent SDK and CLI can import/export the same canonical manifest and recipe, validate action schema, compile reviewed messages and verify actual transactions. Prove that a second client without hosted MOTIVE backend retrieves and uses a published recipe. Do not claim registry itself guarantees semantics; source inspection, local allowlists, runtime validation and transaction checks are separate.

---
## 11 / Workspace, account and permissions
Use the original wallet address as the network-specific account context. Guest mode, public address view and connected signer mode are distinct. Show exact address/chain, switch network only via explicit wallet action, abort stale drafts on change. Never treat a public address as authenticated. No key storage, seed entry, wallet generation for consumer accounts, default delegated authority or server custody. Dedicated deployment wallet is separate from product users.

Assets: native balances and only validated token balance adapters; raw base units and verified decimals. Show network, last observation and partial/unavailable status. Portfolio value only if reliable source exists; no invented fiat prices or unsupported assets treated as zero. Positions and permissions only for integrations with documented read interfaces. Do not claim complete wallet history/allowance enumeration if RPC lacks index support.

Workspace local storage: pins, recent apps, drafts, settings, pending transaction hashes, local export history. No secret/private keys, signatures or sensitive data in analytics. Provide export/import (validated schema), remove local data, hide balances, reset demo, theme preference and clear network-separated cache. No compulsory backend or personal data collection. Optional profile metadata is local or explicitly published as public.

Permissions centre: display supported allowances and proposed new permissions; show exact target, token, amount, expiry if applicable, observed height/time and uncertainty. Revocation only via supported token or wallet action requiring explicit signing. No claim to revoke every historical permission. No background agent/session keys in initial release. Activity combines confirmed chain receipts for tracked operations and supported indexed reads; distinguish submitted, confirmed, reverted, pending/unknown and reconciliation mismatch.

---
## 12 / Transaction review, execution and reconciliation
Before any write: resolve chain identity and signer, validate source and adapter fingerprint, argument types and integer limits, permitted messages, amount/denom, recipients, approval scope, fee/deposit limits, deadline, order, precondition coverage and final assertion. Show plain-language review and inspectable raw messages. Digest binds a canonical representation of reviewed messages plus relevant fee/chain/signer metadata; exact signed-byte/transaction verification must be implemented and tested against actual Amino encoding. Hash of UI text is not signature verification.

Simulation is a separate preflight using supported RPC or gnokey capability; label height/source/time and failure/unavailable. Do not silently bypass a required safety check. A simulation success does not create receipt or guarantee future execution. Guard rechecks conditions in transaction. Prefer verified sign-only transport with comparison before broadcast; if wallet only signs and broadcasts, disclose trusted wallet boundary and reconcile actual messages afterward. Do not claim prevention of wallet substitution if only detected after broadcast.

Store pending intent and expected digest before prompting. One in-flight attempt per intent; distinguish user rejection, network timeout, broadcast acceptance and committed execution. Reconcile by hash and actual network before retry. Unknown result stays unknown; do not automatically resubmit. Check transaction result/error, decoded messages, signer, order, attached coins, fees, events/observed state as supported. Guard success is evidence only if exact final guard message and successful result verified. Historical height queries may not provide proof or height; label node observations and compare independent endpoints/archive where possible. Do not claim historical balance deltas based solely on current balances.

When final assertion fails, application-state changes roll back under verified runtime semantics; fees/sequence and potentially protocol accounting must be reported accurately. A live mainnet negative test is optional only with explicit budget/consent; local/Onyx negative proof plus successful mainnet execution is baseline. No transactions against unrelated users or risky production assets.

---
## 13 / Architecture and zero-cost constraints
Frontend: TypeScript + React/Vite static PWA, open routes and responsive shared components. This avoids a mandatory server and permits local/alternative gateway hosting. Use a pinned maintained Gno client and Adena transport after capability tests. Same domain libraries compile browser and CLI. Do not introduce Next.js server endpoints solely for convenience. Vercel static free tier is preferred; GitHub Pages fallback if routing/hosting policy verified. Cloudflare Worker is optional only for necessary bounded public read proxy/cache; no transaction signing, private key, mandatory D1, paid service or arbitrary RPC proxy.

Gno: compact registry realm and reusable pure assertion/schema packages; small stateful guard realm only where required for direct calls. Typed per-integration guard functions read actual imported contract state and abort on violation. Native bank readonly access for native balance predicates. Use direct caller semantics, immutable versioned paths, bounded arrays/strings, no unrestricted callbacks or dynamic imports. Registry state is publication metadata, not asset custody. Guards must not hold funds or accept arbitrary executable code. SDK builds explicit messages; no generic privileged executor.

Data: local cached index and IndexedDB; on-chain canonical public registry; actual source/metadata fingerprint and evidence. Avoid scanning entire chain on page load. A repeatable index script produces sanitized paged snapshot with counts/statuses; incremental live refresh with rate limits and abort. No external user account database. Service worker caches static shell and validated public metadata only; offline read/draft mode is not live execution. Mainnet writes unavailable offline.

Costs: free Onyx faucet for tests, organizer-funded mainnet deployment conditional, budget fees/storage separately and measure before spending. No founder-funded purchase required; no paid API or AI. Any mainnet execution spends owner-approved test principal and actual fees from dedicated funded account. Never burn funds just to claim usage. No remote background monitoring promises.

---
## 14 / Competitive position and evidence
Memba OS is an existing Gno workspace and app store. Its inspected ecosystem directory sends third-party projects to external tabs; it is not safe to claim that no other Gno super-app exists. Gnoweb already renders realms and generates transaction forms; GnoLens/Gnodelve already provide discovery. RealmFlow's inspected source executes state-changing scenario steps one at a time and evaluates expected output in the client. BOUNCER provides reusable policies for explicitly integrated apps; Scribe offers typed clients and clear signing. Do not claim those projects are inferior in their specialties.

Memba is a serious benchmark, not a confirmed competing submission. Its checked registry includes numerous native OS entries (wallet, DAOs, multisig, store, arcade, feed, live, validators, tokens, NFTs, market, quests, explorer, profile, news, dev report, terminal, learn, meet, radio, notes, settings); the code inventory is not a statement that all are enabled. Its project history, governance, infrastructure and testing are established advantages. MOTIVE must not try to recreate them. Instead prove an unfamiliar compatible realm can be imported, an independently authored manifest can be published and consumed without redeploying the host, and a recipe spanning original independent realms can enforce its final conditions. Optional integration of compatible Memba realms preserves their original rules and attribution; no implied partnership. Do not claim superiority until verified execution demonstrates the architectural difference.

World and Base illustrate shared consumer mini-app experiences; TON/Telegram developer onboarding; NEAR BOS open components/gateways; Solana Mobile distribution; DeFi Saver recipe composition; Stacks transaction postconditions. Adopt their principles, not proprietary infrastructure or content. No world-first or Gno-first broad claim. Differentiation is the combination of native in-host execution of independent apps, open manifest publication, portable recipes and on-chain outcome enforcement.

Judge evidence: demonstrate actual previously unintegrated realm import; compare equivalent sequential vs atomic operations under the same controlled conditions; show final guard failure and unchanged application state; execute corrected mainnet workflow with real verified receipt; show a second non-financial domain and independent client. Compare exact approval counts, fees, storage, observed state, manifest integration effort and limitations. No artificial usage, fake counts, fake app reviews or cherry-picked benchmark claims.

Judging weights reported: technical 40%, appeal 20%, creativity 20%, docs/demo 20%. Strategy: technical proof first, one clear consumer story, documented open extension model, reproducible evidence. Retention comes from genuinely repeated app usage, saved workspaces/recipes and developer integrations, not rewards or artificial transactions. Full roster not audited; no guaranteed win.

---
## 15 / Security, accessibility and release quality
Threats: malicious manifest, XSS in Render content, unsafe remote images/links, type confusion, wrong network, spoofed publisher, stale code, unknown function semantics, unlimited allowance, wrong recipient, reordered messages, unsupported caller context, malicious wallet response, replay/retry, RPC tampering, fee overrun, oversized query, public sensitive data and untrusted local import. Validate schema and caps, sanitize, reject dangerous links, isolate host, pin code, review messages, check signing and reconcile. No raw HTML/JS or app-controlled wallet objects; no arbitrary qeval from untrusted manifest. No private credentials in repo, frontend config, logs or downloadable evidence.

Use independent security review of Gno code and transaction compiler. Test actual runtime caller behavior; authorization must come from chain context, not user-supplied identity. No custody. Registry rejects malformed/oversized entries, duplicate versions, unauthorized updates; bounded pagination and storage estimates. Assertion guards read state without mutating user assets. Fail closed on unavailable required state. Document trust assumptions (wallet, RPC node, reviewed adapters, client, chain execution) and what cannot be guaranteed.

Accessibility: WCAG 2.2 AA targets, semantic structure, keyboard focus, clear text labels, 44 px minimum touch targets, reduced motion, high contrast, screen reader announcements and responsive 320-1440+ widths. Visual status always paired with text. Dark/light themes require complete token coverage, not isolated inversion. Test all screens and error states; no horizontal page clipping, overlapping nav, fake controls or blank dead ends. No disabled-write masquerading as released core app.

---
## 16 / Delivery, funding and evidence gates
Reported schedule: final funding screening cutoff Dec 16 01:00 UTC (02:00 WAT); distribution by Dec 16 13:00 UTC (14:00 WAT); final mainnet submission Dec 18 01:00 UTC (02:00 WAT). Official update mirrored publicly; verify current DoraHacks/organizer announcement before relying on it. Same deployment key for Onyx and mainnet. No assumption funding will arrive. GPAS/package activation and source matching are required checks; successful broadcast alone is not activation.

**Phase 0**: install/pin actual Gno release, confirm endpoints, wallet transport, multi-message rollback, assertion read semantics and storage cost. Choose genuine live integrations from evidence. **Go/no-go:** if atomic protected execution cannot be demonstrated, do not pretend the super-app fulfills its central promise. Fix or explicitly disclose blocker before expanding UI.

**Phase 1**: registry/guard, manifest validation, public runtime, index, safe Render, wallet and real actions; flagship protected workflow on local and Onyx; independently tested app import. **Phase 2**: rich manifests, composer, SDK/CLI, non-trading proof, activity, responsive UX and accessibility; deploy and submit screening build with genuine Onyx evidence. **Phase 3**: funded mainnet deployment, actual package status/source comparison, approved small execution, real receipts, public demo and final DoraHacks links. Prioritize safety and correctness, report incomplete targets. No mandate to spend personally.

Mandatory submission bundle: public repository, working deployment links and realm paths, setup docs, license/attribution, exact source and network manifest, real test/CI evidence, verified transaction links, honest coverage matrix, responsive screenshots, three-minute demo, independent reproduction commands and explicit limitations. Add mainnet Gnoweb URL and realm path at top of submission. Do not represent planned targets as completed.

---
## 17 / Demo narrative and acceptance summary
0:00-0:20 — show a fragmented workflow and explain why partial completion matters. 0:20-0:45 — open mobile-first MOTIVE, search and open an actual independent app; show attribution and real state. 0:45-1:05 — import unfamiliar realm and show native interface and support status. 1:05-1:30 — specify the team payment outcome and inspect compiled calls and constraints. 1:30-1:55 — show real controlled failure and rollback evidence; clearly label test network and fee treatment. 1:55-2:25 — authorize/verify actual mainnet corrected outcome (recorded genuine receipt acceptable, never fabricated). 2:25-2:45 — publish/fork reusable recipe and reproduce via independent CLI/client; show non-trading proof. 2:45-3:00 — explain application platform and verified coverage counts, native Gnoweb evidence and public repo.

Baseline delivery requires real active mainnet guard/registry; protected multi-message operation with independent applications; at least one genuine non-trading app interaction; open manifest publishing/import; user-facing discover/use/compose/manage; cross-device layouts; CLI/SDK reproduction; authenticated or explicitly handed-off signing; precise evidence. Ambitious targets (not guaranteed): 20-30 validated interactive realms, 5-8 rich independent apps, 3 protected compositions; expand only after baseline. Do not call untested counts achievements. Three or more independently developed applications should be functional across the product if verified and funded; if not, disclose exact gap. No screenshots of unimplemented features in final demo.

**Product decisions:** choose declarative host-rendered mini-apps rather than arbitrary code/iframe execution; choose bounded deterministic planner rather than AI; prefer static frontend and optional bounded read proxy; leave original visual palette to builder; prioritize proven integrations over arbitrary count. These choices preserve ambition while reducing risk. See companion handovers for exact tests, contracts and evidence policy.

---
## 18 / Source register and limitations
Primary sources to verify at implementation: https://docs.gno.land/manifesto/ ; https://docs.gno.land/users/interact-with-gnokey/ ; https://docs.gno.land/resources/gnoconnect/ ; https://docs.gno.land/resources/rpc-endpoints/ ; https://docs.gno.land/builders/query-state-api/ ; https://docs.gno.land/users/third-party-wallets/ ; https://docs.gno.land/builders/rpc-clients/ ; https://docs.adena.app/ ; https://github.com/gnolang/gno/blob/v1.8.1/tm2/pkg/sdk/baseapp.go ; https://github.com/gnolang/gno/blob/v1.8.1/gnovm/stdlibs/chain/banker/banker.gno ; https://github.com/gnolang/tx-exports ; https://dorahacks.io/hackathon/gnome-tavern/detail ; https://teapawt.net/_gnoland (mirror; verify original announcement).

Competitor sources: https://github.com/samouraiworld/memba/blob/main/frontend/src/components/appstore/EcosystemDirectory.tsx ; https://github.com/samouraiworld/memba/blob/main/docs/design/os-app-store-audit-and-plan-2026-09-28.md ; https://github.com/HaeunJang271/RealmFlow/blob/main/src/App.tsx ; https://github.com/HaeunJang271/RealmFlow/blob/main/src/lib/gno/adena.ts ; https://github.com/edgeman1/bouncer ; https://github.com/0xGp/scribe ; https://github.com/Hakinz12/pilotstudio .

Design references inspected at time of spec: https://github.com/bibidee/tally (tree 85708c64dd88efa0ecb044a337016b7f781dc251); https://github.com/bibidee/assay (tree edda38e4074bab99f23b3956508d46e7b731bb61). See Design_and_UX for exact files and blob identifiers. Source review, not live visual/device audit. No copying of brand or code without license/authorization.

Candidate integrations: https://gnoswap.io/ ; https://github.com/0xNexuz/dokimi ; https://github.com/elangrr/mandate ; https://github.com/thesithunyein/gild ; https://github.com/CairnWorks-1/slate ; https://github.com/Velt89/dragonhearth ; https://github.com/hazennetworksolutions/coblyn . Their code/deployments are leads; independently verify network, activity, current source and interface. No product implemented or runtime test performed by this specification.
