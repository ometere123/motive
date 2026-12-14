# Release signer (Onyx testnet only)

- `policy.ts`: refuses anything except chain `onyx-1`, the canonical release address, in-namespace package uploads and allowlisted calls/sends; enforces the aggregate ceiling (28,772,200 ugnot remaining), replay lock, unreconciled-submission lock, and signed-bytes equality. Mainnet is refused in code. Tested in `policy.test.ts`.
- `scripts/signer-init.mjs`: creates or restores the key in an encrypted gnokey keybase. Needs `MOTIVE_KEY_PASSPHRASE` (>= 24 chars) in the environment. Seed output is suppressed; the recovery artifact is `signer/keystore.armor` (passphrase-encrypted) plus the passphrase. Recovery was tested with a disposable key: same address restored in a separate home; a wrong passphrase is refused.
- Do not create `keystore.armor` until the passphrase secret exists, so the key is never recoverable only from this VM.
