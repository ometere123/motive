# Release signer (Onyx testnet only)

- `policy.ts`: refuses anything except chain `onyx-1`, the canonical release address, in-namespace package uploads and allowlisted calls/sends; enforces the aggregate ceiling (28,772,200 ugnot remaining), replay lock, unreconciled-submission lock, and signed-bytes equality. Mainnet is refused in code. Tested in `policy.test.ts`.
- `scripts/signer-init.mjs`: creates or restores the key in an encrypted gnokey keybase. Needs `MOTIVE_KEY_PASSPHRASE` (>= 24 chars) in the environment. Seed output is suppressed; the recovery artifact is `signer/keystore.armor` (passphrase-encrypted) plus the passphrase. Recovery was tested with a disposable key: same address restored in a separate home; a wrong passphrase is refused.
- Do not create `keystore.armor` until the passphrase secret exists, so the key is never recoverable only from this VM.

## Established signer (2026-12-14)
- Address (public): `g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er`, key name `motive-onyx`, created with the pinned gnokey.
- Passphrase-encrypted armor stored in the private Cloudflare R2 bucket `motive-signer-backup` at `onyx/motive-onyx.keystore.armor` (written and read back through the owner's Cloudflare connection). It is NOT in this repository.
- Recovery proven: armor restored into a clean keybase gave the identical address; a wrong passphrase was refused.
- Restore in a new session: fetch that object to a temp path, then `MOTIVE_ARMOR_PATH=<path> node scripts/signer-init.mjs`.
- Funding: the Onyx faucet needs human verification; not yet funded, so no writes are made.
