# Owner-controlled deployment signer

The owner supplied public deployment address `g19aucf2f4dxr3fzd5mypppdecyld9gnql8n0z3y` and confirmed that an owner-held `gnokey` controls it, with an offline recovery backup. A public Onyx RPC account response on 2026-12-13 returned 300000000ugnot (300 GNOT), account number 9214 and sequence 0. The query response did not supply a useful height, and must be refreshed before signing. No deployment key has been created in this environment. Use the owner's existing `gnokey` and the same public address for Onyx and mainnet. Onyx execution is authorized by the owner; mainnet expenditure requires separate explicit approval and a cap.


## Signing arrangement

The owner keeps their encrypted keybase and password on their own machine. For each reviewed transaction, prepare the exact unsigned transaction and transfer it to that machine over an owner-approved channel. Independently inspect chain ID, signer, sequence, ordered messages, fee, maximum deposit and every attached coin. Re-query the correct network and require a fresh review if account sequence, state, source or plan changed. The owner can use the [official air-gapped `gnokey sign` workflow](https://docs.gno.land/users/interact-with-gnokey/#making-an-airgapped-transaction) with the actual chain ID, account number and sequence, then broadcast from their own machine after review. A signed transaction is broadcast-capable and should be shared only when the owner intends to authorize exactly that transaction. Never use a local test key for either public network.

The project does **not** yet implement complete unsigned transaction export, signature verification, a reliable Onyx POST transport, actual public-chain execution or receipt reconciliation. The handoff is an available Gno signing arrangement, not a tested MOTIVE wallet integration. No transaction should be signed or broadcast based solely on this document.

## Preparing namespace sources without a key

After receiving the public address, `node scripts/prepare-deployment.mjs --owner <public-g1-address>` creates a local `release-artifacts/<address>/` review bundle containing candidate source, address-derived package paths and SHA-256 file digests. It does not access keys, make a transaction, send a request or prove ownership. The current source is an unreviewed prototype; the resulting paths are proposed only and neither deployed nor GPAS-approved. The command refuses to overwrite an existing bundle. Review the contracts, independently compare the file digests and complete local and Onyx validation before any signing.


## Offline transaction draft tooling (not ready to sign)

The pinned Gno Amino implementation in `tools/txinspect/cmd/txdraft` can generate an unsigned single-message `MsgAddPackage` with an explicit creator-owned realm path, gas fee, gas limit and maximum storage deposit. It never signs or broadcasts. `./scripts/verify-txdraft.sh` compares its output with `gnokey maketx addpkg -broadcast=false` for a disposable local-only key. This checks serialization compatibility, not contract safety or Onyx compatibility.

The current owner-specific source bundle is a prototype, not a reviewed deployment. Network-compatible package behavior, source review, GPAS policy, node freshness, package status, fee, gas and storage deposit are not established; no transaction is approved for signing. Once those gates have been checked, regenerate a draft using fresh parameters, review the complete JSON and embedded source, and verify its digest over a trusted channel. The unsigned transaction itself is not bound to a chain: `gnokey sign` binds it to `-chainid onyx-1`, `-account-number` and `-account-sequence`, all freshly verified immediately beforehand. The pinned CLI accepts `gnokey sign -chainid onyx-1 -account-number <fresh-number> -account-sequence <fresh-sequence> -tx-path <reviewed-unsigned-file> <key-name>`; by default it updates that file. Do not execute this illustrative command with placeholders or with the current prototype bundle. Signing and broadcasting are separate steps, and a signed transaction is broadcast-capable. Verify the actual result, active package status and GPAS separately. Mainnet requires a separate reviewed transaction and explicit expenditure approval.

## Current Onyx batch

The guard upload at sequence 0 is complete. Do not repeat it. On the owner machine run `python3 scripts/sign-onyx-batch.py` with pinned gnokey on PATH. Only the registry and Dokimi guard are included. Account 9214 sequence 1 and balance 298772200ugnot are required. SHA-256 of the unsigned file is 4c4f8c5cf1d096a849dc595737e0b5c6f6b4f2f0b9da76789f0baf8c83da80be. Maximum cost under checked parameters is 10.4 testnet GNOT including two 5 GNOT storage caps. The prior debit leaves 28.7722 GNOT authorized before this batch. Local batch measurements do not predict Onyx cost. Stop on simulation failure or unknown status. Never commit a signed file. Only send the signed batch to the intended submitter after successful simulation.

## Autonomous signer investigation

The owner has withdrawn manual terminal and per-transaction signing as an available workflow. The existing batch instructions are historical and are not a requested owner action.

The managed environment currently reports no Vault bindings, runtime variables or outbound identities. Its configuration API can bind an existing vault_secret_id but cannot create a Vault secret, provide an owner recovery public key or verify a recoverable persistent backup. No Vault or remote Gno signer connector is available. Local GPG installation alone does not establish owner recovery. No replacement production key has been generated.

A supported next access boundary is an owner-provisioned protected secret reference for a dedicated signer, with independently controlled recovery, or an authenticated remote signer capable of the pinned Gno signing payload. The existing recovery phrase must not be supplied. Until recovery and signing access are verified, public writes remain blocked and existing guard evidence is preserved.

## Fresh identity mandate

The previous address is historical and must not sign future deployments. packages/core/release.ts records an unset canonical identity and preserves the aggregate 30 GNOT authorization, with 1.2278 GNOT historical observed expenditure. Legacy batch signing scripts now stop before any key access.

The environment configuration API supports binding existing Vault references, but provides no create-Vault, create-environment or recovery-key handover operation. A directory search for HashiCorp Vault and Gno signing found general cloud/hosting integrations, without a verified Gno signer and owner-recoverable backup flow. No alternative signer has been provisioned and no faucet request made for a nonexistent address. An authenticated protected signing service plus owner recovery remains the required account-access boundary. This does not authorize use of the retired wallet.
