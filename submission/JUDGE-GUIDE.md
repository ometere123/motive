# Judge verification guide (≈ 5 minutes, read-only)

1. Open the live app: https://motive-hackathon.vercel.app — Home → Apps (live catalogue) → Compose → Proof.
2. **Proof**: press “Verify all N transactions”. Each row fetches the block from the public Onyx node and compares result and decoded messages with the plan MOTIVE authorized (deliberate failures show the guard revert).
3. **GPAS**: https://gpas.onyx.testnets.gno.land/ — look up each path in `EVIDENCE.md`; all three read `passed`.
4. **Rollback / corrected success**: Proof items “Dokimi + WUGNOT with wrong final guard” (failure) and “Corrected Dokimi + WUGNOT composition” (success); equivalent atomic vs sequential items `eq-*`.
5. **Wallet**: Compose → review a wrap → Connect Adena → network switch → sign (needs your own testnet funds; never use a funded main wallet).
6. **Registry / Studio**: Apps shows apps published by an independent account without redeploying the host; Studio reviews and wallet-signs publish, recipe publish, fork and deprecate.
7. **CLI without frontend**: `npx @motive-gno/cli registry --file deployment/canonical.json --recipe wrap-and-pay --version 1`; `evidence/cli/` holds two executed runs.
8. **Packages**: `npm view @motive-gno/sdk version` → 0.4.0 (schema, sdk, cli, create-app).
9. Repo: https://github.com/ometere123/motive — `npm ci && npm test`.
