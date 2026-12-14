# Security and release status

This project is not ready for production or custody of assets. The public browser UI does not authorize or broadcast transactions. The Onyx outcomes guard is active. The address-bound registry and Dokimi guard await deployment. No external audit has occurred.

## Trust boundaries

- RPC results are untrusted observations; HTTPS and a network-ID response are not a state proof. Public nodes sampled have transaction indexing off. The UI handles network errors and treats render output as text, but has no complete receipt verifier or verified write path. Account balances, final outcomes and transactions must not be inferred from the UI.
- A local manifest is untrusted. The preview accepts a bounded strict schema, renders text as text and permits bounded plain text Render reads from a validated realm path on the selected network. Publisher text is not identity proof. No manifest can add an action adapter or trigger a transaction. Registry data must be validated, provenance checked and kept separate from adapter authorization.
- The outcome candidate uses static WUGNOT imports, read-only banker and exact/threshold checks; it requires a direct user call, expected signer and no attached funds. Final checks apply only to their specified predicate; they cannot establish unknown internal side effects or bound gross expenditure. A local-only compiler and ordering proof exist; the public-network compiler, reviewed deployment binding and wallet transport needed to make those checks meaningful are absent.
- WUGNOT Deposit requires a direct origin call. The local negative test demonstrates rejection of an intermediary on the pinned VM, not authorization semantics for other applications or all deployed versions. Source changes, chain mismatch or unsupported getters must block an adapter.
- Registry ownership is derived from the direct caller, versions cannot be overwritten, and payload digest is computed on-chain. It now limits each publisher to 128 versions and each page to 50 entries; independent publishers can still consume storage and evade per-address quotas, so economic and Sybil analysis remains necessary. Forks bind a parent digest. Registration verifies caller and digest but permits opaque data. Consumers must independently compare the embedded publisher with the caller-bound publisher, as the MOTIVE decoder does. It is a prototype, not an approved publisher registry.
- Keys are never held by the browser. Local test keys are disposable and must not fund or deploy anything publicly. Owner-controlled backup, a signing path and explicit consent for mainnet spending are prerequisites for production.

## Outstanding checks

Run full native contract and fuzz/adversarial coverage, verify sender and fee/sequence behavior on Onyx, inspect active sources and package activation, implement safe receipt decoding and reconciliation, test wallet message ordering and mobile handoff, review dependency licenses, enforce a production CSP, assess denial-of-service and storage limits, and verify all supported browsers and physical devices. No simulation or fixture proves a public-chain outcome.

A decoded-transaction field comparator accepts only supported call/send shapes and compares message order, sender, coins, fees and memo. It does not authenticate a signature, source node, block, transaction hash, chain or execution result and cannot issue a verified receipt.

The block-height observer hashes raw transaction bytes against a supplied hash and pairs them with a node-reported block result. It checks the chain ID and height, but a load balancer may serve the block and results from different nodes. It does not verify a Merkle proof, a signature, a reviewed intent or an outcome. The Activity screen explicitly labels this limitation.

## Onyx desktop boundary

scripts/desktop.mjs uses only pinned local binaries, onyx-1 and the documented current-testnet RPC. Review hashes must come from the owner's fresh desktop review. Never accept the hash accompanying an untrusted intent as authorization. Keep the checkout, keybase and ~/.motive private and trusted. An attacker controlling the workstation or RPC is outside the protection of this flow. The signer checks current balances, account, sequence, source files and height before proceeding. gnokey dry-run may rewrite gas or blank a signature in its simulation request. The separate Go verifier compares the actual signature with the approval. A valid signature is broadcast-capable even if simulation fails. Deadline guards cannot prevent ante fees. Per-account sequence locks guard repeated CLI attempts on one machine only. Never erase an attempt to retry an uncertain broadcast. No hosted key or session approval exists.

The fixed Dokimi Count() read has no parameters. Publishing and composition do not allow custom expressions. Source checks cover named files and do not attest to all dependencies. The service worker only stores same-origin build files. Local manifests, unsigned drafts and watch addresses are public data and should be treated as untrusted.
