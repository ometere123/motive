# MOTIVE

**Live app:** https://motive-hackathon.vercel.app (Onyx testnet; mainnet is not authorized or used)

Mobile-first Gno.land super-app and developer toolkit for independent mini-apps and outcome-protected, single-transaction composition. **Status: Onyx testnet release deployed (see [submission/](submission/)); not yet submitted to DoraHacks (owner action).** See [Status and limits](#status-and-limits).

## npm packages (public, free, MIT)

| Package | Purpose | Install |
|---|---|---|
| [`@motive-gno/sdk`](https://www.npmjs.com/package/@motive-gno/sdk) | Bounded read client, protected plan composition, deployment gate, transaction verification | `npm install @motive-gno/sdk` |
| [`@motive-gno/cli`](https://www.npmjs.com/package/@motive-gno/cli) | `motive` command: discover, inspect, validate, plan, verify | `npm install -g @motive-gno/cli` (0.4.0: adds `review`, `execute`, `registry --recipe`) |
| [`@motive-gno/schema`](https://www.npmjs.com/package/@motive-gno/schema) | Versioned manifest, recipe and address/path validators | `npm install @motive-gno/schema` |
| [`@motive-gno/create-app`](https://www.npmjs.com/package/@motive-gno/create-app) | Scaffold a MOTIVE-compatible mini-app | `npm create @motive-gno/app my-app -- --id my-app --publisher g1... --realm gno.land/r/...` |

The app, CLI and SDK share one engine: `src/` imports `@motive-gno/sdk` from `packages/sdk/src`, and the CLI is a thin wrapper over the same exports. The SDK holds no keys and never signs or broadcasts. The CLI is read-only except `review`/`execute`, which hand signing to the user's own `gnokey` keyring (explicit key name, approval by review SHA-256); there is no hosted signer. Developer guide: [SDK.md](SDK.md) and `public/developers.html`.

## Verify everything without GitHub Actions

```sh
npm ci
npm run verify          # types, unit tests, package build, clean-directory package install test
npm run build           # static app
```

Needs only Node >= 20 and npm. GitHub Actions runs the same commands on free standard runners (`.github/workflows/checks.yml`); no paid runners or services are used. Native Gno checks (`./scripts/setup-gno.sh` then the `verify-*-local.sh` scripts) additionally need Go and network access to fetch the pinned toolchain.

## Releasing packages

`node scripts/release-packages.mjs` (dry run) builds, tests and verifies the tarballs in a clean directory. `--publish` publishes any version not yet on npm, using `NPM_TOKEN` from the environment only (temporary `0600` npmrc outside the repository, never printed or packed). Bump the shared version in all four `package.json` files, keep internal dependencies pinned to it, then release. After publishing, `MOTIVE_FROM_REGISTRY=<version> npm run verify:packages` re-tests the registry artifacts.

## Status and limits

**Onyx testnet (`onyx-1`) is live; mainnet is untouched.** Deployer `g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er` runs the outcomes guard, Dokimi guard and registry (GPAS passed, source digests verified: `node scripts/verify-onyx.mjs`). Real Onyx executions, including deliberate failures that roll back earlier changes and corrected successes, are listed in the app's **Proof** screen (each re-checked live against the node) and in [evidence/onyx/README.md](evidence/onyx/README.md). Judges: start at [JUDGE.md](JUDGE.md).

The acceptance ledger is [PROGRESS.md](PROGRESS.md): 91 IDs audited individually with network, reproduction and a named gap for every non-PASS row. Honest summary (2026-12-15): 79 PASS, 8 PARTIAL, 4 pending the separate mainnet phase; strict testnet completion 79/87 = 90.8%, weighted (PARTIAL = 0.5) 95.4% excluding the four mainnet IDs (no NOT RUN or BLOCKED rows remain). A real Adena extension run (rejection, mixed-message approval, hash, on-chain reconciliation) is documented in [evidence/adena/README.md](evidence/adena/README.md). GnoSwap is explicitly unsupported (no verified executable liquidity route). Local, mocked and public-network evidence are labeled separately. The autonomous release signer is separate from user wallets and is not reachable from the frontend. See [CONTINUATION.md](CONTINUATION.md).

## Original release documents
[CLAUDE.md](CLAUDE.md), [AUTONOMOUS_RELEASE.md](AUTONOMOUS_RELEASE.md), [SIGNING.md](SIGNING.md), [RELEASE_GATES.md](RELEASE_GATES.md), [SECURITY.md](SECURITY.md), [CONTRACT_REVIEW.md](CONTRACT_REVIEW.md), [DESIGN.md](DESIGN.md), [INTEGRATIONS.md](INTEGRATIONS.md), `specifications/`.

Author and maintainer: PAPITO ([ometere123](https://github.com/ometere123)). License: MIT, Copyright (c) 2026 PAPITO ([LICENSE](LICENSE)); third-party dependencies keep their own licenses.
