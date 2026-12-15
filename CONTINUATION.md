# Continuation (agent-facing)

Last checkpoint: see `git log -1`. Branch `main` of public repo `ometere123/motive`; author and maintainer PAPITO.

## Done and verified this session
- npm workspaces: `@motive-gno/schema|sdk|cli|create-app` 0.1.0 **published** (public, MIT; 0.1.1 carries PAPITO author metadata) and re-tested from the registry in a clean directory: `evidence/fresh/npm-registry-clean-install-2026-12-14.log`. App, CLI and SDK share one engine.
- Fail-closed deployment loader (`loadDeployment`), protected plan composition/verification (`plan.ts`), unit tests (`npm test`), `npm run verify` (works without GitHub Actions), free-runner CI, manual `release-packages` workflow.
- Pinned Gno toolchain built; native local checks pass (`evidence/fresh/native-local-2026-12-14.log`, plus `verify-owner-packages-local.sh` with a fixture owner). Mocked-RPC browser regression passes (emulation only).

## Real blockers
1. **Adena/real-device wallet tests (F08, U08)**: need an actual wallet on a device; adapter is unit-tested with a labeled mock.
2. **DoraHacks submission**: account-level action; materials in SCREENING.md/JUDGE.md.
3. **Vercel**: no deploys before 2026-12-15 00:00 UTC; then check quota (free limit returned 402 earlier); Netlify free fallback allowed.
4. **Mainnet**: prohibited until separate consent and funding. Remaining Onyx budget 5,085,900 ugnot at last reconcile.

## Next executable tasks
- Retry Vercel deploy of the branch tip; verify live origin serves that commit.
- Once a signer exists: set `deployment/canonical.json` ACTIVE with source digests, deploy outcomes/dokimioutcomes/registry to Onyx within the 28,772,200 ugnot remaining ceiling, record receipts.
- Remaining product gaps vs the 91 IDs are listed in PROGRESS.md (most rows NOT RUN).

## Update 2026-12-14 (late)
- Signer: key `motive-onyx` (g1yu7fn0...n6er) backed up (encrypted) in private R2 bucket `motive-signer-backup/onyx/`; restore with scripts/signer-init.mjs using MOTIVE_ARMOR_PATH. Demo publisher key backed up the same way.
- Onyx: outcomes, registry, dokimioutcomes deployed, GPAS passed, source verified (`node scripts/verify-onyx.mjs`). Public rollback + corrected success, protected native payment, independent publication: evidence/onyx/README.md. Spend ledger: evidence/onyx/ledger.json; reconciled to chain, 5,085,900 ugnot left under the ceiling at 2026-12-14 (see deployment/canonical.json budgetUgnot).
- Pipeline: `scripts/onyx-addpkg.sh`, `scripts/onyx-tx.mjs` (policy-gated; EXPECT_FAIL=1 only for deliberate failing demos). Update deployment/allowlist.json for each new call.
- Next: wire the host UI to deployment/canonical.json and registry discovery; WUGNOT/GnoSwap protected flows (policy currently forbids calls with sent funds); Vercel deploy after 2026-12-15 00:00 UTC (quota check); npm release when package changes justify; DoraHacks submission; F05-F11, D*, E*, U*, remaining NOT RUN rows.

## Update (composition done)
- Done: host live registry discovery, signer policy for funded WUGNOT calls, Dokimi+WUGNOT and multi-recipient rollback/corrected receipts, ledger reconciled. Demo keys (publisher, recipient) backed up in R2 `onyx/`.
- Remaining: remaining spend is only ~9.3 GNOT, spend sparingly; GnoSwap unsupported; Vercel deploy after 2026-12-15 00:00 UTC; npm release after SDK/CLI wiring; DoraHacks; video; remaining NOT RUN rows.
