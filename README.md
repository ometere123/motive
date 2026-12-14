# MOTIVE — fresh repository / fresh deployment

This is a **source bootstrap, not a completed application**. It can seed a new repository without access to the old one. The implementation is recovered from the supplied Codex checkpoint `77b4da637b1ffca372860b86cb8d144dee1ddccc`. The old deployment, unsigned proposals, previous CI and demonstration are historical. No new wallet has been generated; no transaction has been signed or submitted by this handover.

**Claude Code:** Read `CLAUDE.md` first, then `START-HERE.txt`, `AUTONOMOUS_RELEASE.md`, `SIGNING.md`, `RELEASE_GATES.md` and all seven files in `specifications/`. The original specifications and 91 baseline requirements are binding. `PROGRESS.md` is reset for fresh verification. `historical/PROGRESS.md` preserves prior status. `deployment/canonical.json` deliberately has no canonical address.

## Builder commands (not founder tasks)
The coding agent installs the pinned genuine toolchain and Node 24, runs `python3 scripts/check-handover.py`, `npm ci`, `make test`, `make build`, the native/local checks in `.github/workflows/checks.yml`, and `make e2e` using supported Chromium. Existing tests exercise the historical local fixture namespace only. Live scripts require a verified new `MOTIVE_PUBLIC_ORIGIN`. `make verify-onyx` deliberately fails until rebuilt for the new canonical identity. `packages/core/release.ts` keeps public write preparation disabled. Do not remove that gate until signer, network, source and budget checks are implemented. Never broadcast with historical addresses or old signed/unsigned proposals.

## Repository and deployment
Seed a new clean git history. Do not import the previous history bundle or depend on the old repository URL. Commit source, lockfiles, requirements, and reviewed public evidence only after a secret scan. Obtain authorized GitHub, hosting and DoraHacks access using supported account connections. Deploy static Vite on an existing free Vercel project only if explicitly authorized to replace it; otherwise use a fresh free project. No database, paid services, relayer, embedded deployment private key or unauthorized spend.

## What remains
Fresh encrypted/recoverable autonomous signer, legitimate faucet funds, new packages and GPAS, actual Onyx protected execution, independent publisher and receipt verification, complete wallet/runtime/composer/SDK, UI and security acceptance, public repo, current frontend/demo, screening and separately authorized mainnet. See the detailed runbook. No guarantee of organizer funding or cloud permissions.
