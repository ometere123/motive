# Reopened acceptance ledger (2026-12-15, branch `continuation/maturity`)

Source of truth for statuses: `scripts/audit-progress.py` -> `PROGRESS.md`. All 91 original IDs are preserved. Statuses below were reassessed against the **original acceptance text** in `specifications/`, not against what is implemented.

## Totals

| Measure | Value |
|---|---|
| PASS / PARTIAL / PENDING | 81 / 6 / 4 (previously 79 / 8 / 4) |
| Strict completion excluding mainnet (87 IDs) | 81/87 = **93.1%** |
| Weighted excluding mainnet (PARTIAL = 0.5) | (81 + 3)/87 = **96.6%** |
| Strict including mainnet (91 IDs) | 81/91 = **89.0%** |
| Weighted including mainnet | (81 + 3)/91 = **92.3%** |

Pending: R02-R05 (mainnet deployment, execution, release, independent mainnet proof). They require legitimate mainnet funding and explicit owner consent. 100% is not claimed.

## The eight formerly PARTIAL requirements

### E02 Visual manual composition -> PASS
- Spec: add/reorder/delete typed actions, dependency checks and condition cards.
- Implemented: action list for the three reviewed typed actions (Dokimi register, WUGNOT wrap, native send). Add, remove (wrap is required), reorder with keyboard-operable controls, per-action validity with plain reasons, dependency notes (payment after wrap; experiment excludes payment) and condition cards derived from the reviewed guard messages.
- Verified: `scripts/e2e-actions.mjs` (18+ checks), `scripts/e2e-composer.mjs`, `packages/sdk/src/onyx.test.ts`.
- Limitation: the catalogue is three adapters by design; arbitrary realm calls are refused (safety). Status rests on "typed actions", which the spec uses.

### S03 Security tests -> PASS
- Spec: malicious manifest, stale state, malformed RPC, untrusted handoff, wrong chain, bad hash, replay.
- Verified: malicious manifest/markdown/DOM (`markdown.test`, `fuzz.test`, `negative.test`, `Rich.test`); stale state and **replay** (new `replay.test.ts`: moved sequence, other account, deadline within 3 blocks, moved chain state, tampered intent, backwards height); malformed RPC (`rpc.test`, `fuzz.test`); untrusted handoff (`recipe-intent.test`, `fuzz.test`, `cli.test`); wrong chain (`onyx.test`, `wallet.test`, e2e); bad or unrelated hash and mismatch (`attempts.test`, real Adena run).
- Limitation: no external penetration test or audit.

### D20 Availability classification -> PARTIAL
- Spec: distinct projects, raw realms, active, readable, tested write, rich, composable counts per chain.
- Implemented: Apps shows packages, projects, namespaces, verified-active, activation-unknown, plus an Onyx breakdown (readable sample, tested-write list, composable claim) from `evidence/coverage-2026-12-15.json`.
- Gap: GPAS pending/failed cannot be distinguished for arbitrary realms (GPAS status has no CORS and MOTIVE has no backend); readable/rich are sampled, not a census; no mainnet breakdown.

### D03 Deployed vs inert/unknown/missing -> PARTIAL
- Implemented: MOTIVE realms verified active (digest + GPAS); others labelled "activation not checked"; failed reads are shown as such; activation is never inferred from the archive.
- Gap: GPAS/package metadata for arbitrary realms is not readable from the browser, so "inert" cannot be established for them.

### U08 Mobile wallet capability/handoff -> PARTIAL
- Implemented and tested: unsigned handoff link (intent only, in the URL fragment), desktop review refreshed from chain, hash-return reconciliation by hash plus saved review.
- Verified with the real extension on desktop (fresh profile, `evidence/adena-2026-12-15/`).
- Gap: no physical phone or mobile wallet was used, so the mobile signing path is unverified.

### E16 Flagship independent financial composition -> PARTIAL
- Implemented and proven on Onyx: WUGNOT + Dokimi composition, recipient and balance assertions, atomic vs sequential comparison.
- Gap: GnoSwap is explicitly unsupported (no verified executable liquidity route), so no live quote or allowance assertion; the alternative is disclosed.

### F10 Mainnet cost budget -> PARTIAL
- Implemented: measured Onyx cost ledger (`COSTS.md`); mainnet estimates (a cap proposal for owner approval is future Phase 6 work).
- Gap: no owner-approved mainnet caps exist; mainnet figures are estimates.

### R08 Final owner blockers -> PARTIAL
- Open, owner-dependent: mainnet funding and consent, DoraHacks submission and its CAPTCHA, YouTube publication, physical-device testing. None were performed or bypassed.

## Genuine wallet evidence
See `evidence/adena-2026-12-15/README.md` (Adena 1.24.1, fresh profile, throwaway wallet, real approvals, block 1888374). The mocked-wallet suite is labelled as mocked wherever cited.
