# Competitive evidence (R07) — honest and bounded

No first-of-its-kind claim is made. Other products were read from their public READMEs (2026-12-14), not run, so their descriptions below are what *they say*, not our verification. Where MOTIVE is measured, the evidence file is named.

## Memba (multisig and DAO governance app) — external links vs native import
- Public description ([samouraiworld/memba](https://github.com/samouraiworld/memba)): Adena connection, proposing GNOT sends and contract calls, multisig from member public keys. Status of mainnet features is described inconsistently across its README and releases.
- Difference for the *realm discovery and import* job only: MOTIVE reads any realm path directly from the chain (`vm/qfuncs`, `qrender`, `qfile`), classifies it, renders its public view as safe text/Markdown and builds typed read forms inside the host (`scripts/e2e-ui.mjs`, `scripts/e2e-registry-live.mjs`; D01–D08 in PROGRESS.md). We did not run Memba to verify whether it links out or imports natively, so we claim nothing about its behaviour. Memba solves a different primary problem (multisig custody) that MOTIVE does not attempt.

## RealmFlow (browser workflow runner) — sequential steps vs actual rollback
- Public description ([HaeunJang271/RealmFlow](https://github.com/HaeunJang271/RealmFlow)): composes multi-step realm scenarios with `{{stepN.output}}` chaining and submits through Adena.
- A chain of separate transactions has no all-or-nothing property across steps by construction of the chain: each transaction commits on its own. We measured exactly that on Onyx: a send committed and stayed after a *later* assertion failed (`baseline-sequential-*`, `evidence/fresh/baseline-comparison.md`), whereas the same shape inside one MOTIVE guarded transaction was reverted (`payment-failing`, Proof screen, decoded and checked live).
- We did not run RealmFlow, so we do not claim it fails to offer atomic composition; we only state what sequential execution does, measured.

## What MOTIVE does not claim
- No audit, no user adoption, no mainnet execution, no verified Adena wallet-signed transaction (see `evidence/fresh/adena-real-wallet-attempt.md`), no GnoSwap/DEX route.
- Atomic rollback is a property of Gno transactions; MOTIVE's contribution is the guard realms, the compiler that appends the final outcome check, and the review/proof tooling around it.
