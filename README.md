# MOTIVE

Mobile-first Gno.land super-app and developer toolkit for independent mini-apps and outcome-protected, single-transaction composition. **Status: release candidate in progress; not a completed submission.** See [Status and limits](#status-and-limits).

## npm packages (public, free, MIT)

| Package | Purpose | Install |
|---|---|---|
| [`@motive-gno/sdk`](https://www.npmjs.com/package/@motive-gno/sdk) | Bounded read client, protected plan composition, deployment gate, transaction verification | `npm install @motive-gno/sdk` |
| [`@motive-gno/cli`](https://www.npmjs.com/package/@motive-gno/cli) | `motive` command: discover, inspect, validate, plan, verify | `npm install -g @motive-gno/cli` |
| [`@motive-gno/schema`](https://www.npmjs.com/package/@motive-gno/schema) | Versioned manifest, recipe and address/path validators | `npm install @motive-gno/schema` |
| [`@motive-gno/create-app`](https://www.npmjs.com/package/@motive-gno/create-app) | Scaffold a MOTIVE-compatible mini-app | `npm create @motive-gno/app my-app -- --id my-app --publisher g1... --realm gno.land/r/...` |

The app, CLI and SDK share one engine: `src/` imports `@motive-gno/sdk` from `packages/sdk/src`, and the CLI is a thin wrapper over the same exports. None of the packages holds keys, signs or broadcasts. Developer guide: [SDK.md](SDK.md) and `public/developers.html`.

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

The acceptance ledger is [PROGRESS.md](PROGRESS.md) (91 IDs, evidence-linked, no silent reductions). The release gate in `deployment/canonical.json` is **closed**: no recoverable autonomous signer, no fresh Onyx deployment and no public contract writes exist yet, and mainnet is neither funded nor authorized. Prior local and public observations in `evidence/` and `historical/` are archived, not fresh proof. See [CONTINUATION.md](CONTINUATION.md) for exact blockers.

## Original release documents
[CLAUDE.md](CLAUDE.md), [AUTONOMOUS_RELEASE.md](AUTONOMOUS_RELEASE.md), [SIGNING.md](SIGNING.md), [RELEASE_GATES.md](RELEASE_GATES.md), [SECURITY.md](SECURITY.md), [CONTRACT_REVIEW.md](CONTRACT_REVIEW.md), [DESIGN.md](DESIGN.md), [INTEGRATIONS.md](INTEGRATIONS.md), `specifications/`.

Author and maintainer: PAPITO ([ometere123](https://github.com/ometere123)). License: MIT, Copyright (c) 2026 PAPITO ([LICENSE](LICENSE)); third-party dependencies keep their own licenses.
