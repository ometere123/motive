# MOTIVE — project text

**Name:** MOTIVE
**Tagline:** Discover Gno apps. Use them together. Every outcome guarded on-chain.

## Short description (≤ 280 chars)
MOTIVE is a consumer super-app for Gno.land: discover real realms and independently published mini-apps, compose actions from several apps into ONE reviewed transaction, and let on-chain guard realms revert everything if the final outcome is wrong.

## Long description
MOTIVE turns Gno.land from a list of packages into a place people can actually use apps together. It reads the live chain (realms, functions, renders), lists mini-apps that anyone can publish to an on-chain registry without redeploying the host, and lets a user combine actions from independent apps (for example a WUGNOT wrap, a native payment and a Dokimi experiment registration) into a single transaction.

Every composed transaction is bracketed by guard messages calling MOTIVE's guard realms. The guards assert exact starting and final balances and a block deadline. If any condition fails, the whole transaction reverts, including the effects of other apps. The review screen shows the exact unsigned messages, condition cards, maximum cost and the account sequence before anything reaches the wallet. MOTIVE never holds user keys: users sign in their own Adena wallet (or with their own `gnokey` through the CLI), and receipts are checked by decoding the signed on-chain bytes and comparing them with the reviewed plan.

## Problem
Gno.land has thousands of realms but little consumer-grade discovery, no safe way to combine independent apps, and no shared notion of "this multi-step action either does exactly what you reviewed, or nothing". Sequential transactions leave users with partial results.

## Solution
1. **Discover** — live realm catalogue with honest tiers (packages → projects → readable → interactive → tested writes → composable).
2. **Use** — safe declarative mini-app runtime (no arbitrary code), installable on-device.
3. **Compose** — typed, ordered actions, explicit conditions, one guarded transaction.
4. **Publish** — independent publishers sign registry transactions in their own wallet (publish, fork with parent-digest provenance, deprecate); recipes are version-pinned and import into the same review.
5. **Prove** — Proof screen re-checks real Onyx transactions against the node; reconcile any hash against a reviewed plan.
6. **Build** — `@motive-gno/{schema,sdk,cli,create-app}` on npm; the CLI can review and execute a plan with the user's own gnokey key, with no frontend.

## Innovation
- Cross-app outcome guards: a general atomic "all-or-nothing, and exactly this result" wrapper over independent realms.
- Receipts bound to the approved plan, with node observation / confirmed / failed / unknown / mismatch kept distinct.
- Persisted wallet-attempt records that block a second authorization until an uncertain first one is reconciled.
- Registry-based independent publishing with parent provenance, usable from the app, SDK and CLI.

## Users
Gno users who want to try apps safely, app publishers who want distribution without hosting a frontend, and developers who need a typed SDK/CLI to build guarded multi-app flows.

## Native Gno integration
Three Gno packages deployed on Onyx by the canonical deployer: `outcomes/v1`, `dokimioutcomes/v1`, `registry/v1`; all passed GPAS. Integrations exercised on-chain: WUGNOT (`gno.land/r/gnoland/wugnot`) and Dokimi v1. GnoSwap is **not** supported (no verified executable route).
