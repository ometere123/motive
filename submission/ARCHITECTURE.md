# Architecture

```
Browser app (Vite + React, Vercel)         CLI / SDK (npm, Node)
  Discover · Apps · Compose · Studio          review · execute (own gnokey) · observe · registry
  Proof · Account                                     │
        │  read-only RPC (CSP-limited)               │
        ▼                                             ▼
   @motive-gno/sdk  ── review (fresh chain read, account sequence, deadline) ──► unsigned tx
        │                                                │
   user wallet (Adena) / own gnokey  ◄── signs exactly the reviewed messages ──┘
        │
        ▼
 Gno.land Onyx (onyx-1): [AssertDeadline, pre-guards] + app actions + [post-guards]  → one transaction
        guard realms: outcomes/v1 · dokimioutcomes/v1 · registry/v1
```

- **No server, no hosted signer.** The public bundle contains no keys or deployment-signer code (checked on the production bundle). The release signer used for deployment is a separate, policy-gated tool that is not part of the app.
- **Guards**: `outcomes/v1` (native/WUGNOT exact balance and deadline), `dokimioutcomes/v1` (Dokimi count), `registry/v1` (versioned apps and recipes: Publish, Fork, Deprecate; publisher = caller).
- **Review → authorize → reconcile**: review binds the intent, account sequence and a SHA-256; authorization first writes an attempt record (see Security), then the wallet is asked; the returned hash is located in a block, decoded and compared with the reviewed messages (a lower wallet fee is accepted, a higher one is not).
- **Receipt states**: simulation (none claimed), node observation, confirmed, failed on chain, unknown, mismatch.
- **Mini-app runtime**: declarative manifest (text, reads, adapter-backed actions); adapters are an approved list; unapproved adapters fail closed.
- **Packages**: `@motive-gno/schema` (manifest/recipe), `sdk` (reads, review, decode, registry, wallet boundary), `cli`, `create-app` (scaffold).

Source map: `src/` (app), `packages/*`, `contracts/*` (Gno), `deployment/canonical.json`, `signer/` and `scripts/` (release tooling), `evidence/`.
