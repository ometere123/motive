# @motive-gno/schema

Versioned, strict schemas and validators for [MOTIVE](https://github.com/ometere123/motive) mini-app manifests, recipes and Gno address/realm-path syntax. No network access, no wallet code.

```sh
npm install @motive-gno/schema
```

```ts
import {parseDocument, validateManifest, isGnoAddress} from '@motive-gno/schema';

const value = parseDocument(text);          // rejects duplicate/unsafe keys, >32 KiB, depth >12
const result = validateManifest(value);     // strict zod schema; unknown fields are errors
if (!result.success) console.error(result.error.issues);
```

| Export | Purpose |
|---|---|
| `parseDocument(text, maxBytes?)` | JSON parse that rejects duplicate keys, `__proto__`/`constructor`, oversize and deep documents |
| `manifestSchema`, `validateManifest`, `resolveManifest` | Mini-app manifest v1 (presentation metadata only; grants no authority) |
| `recipeSchema`, `validateRecipe`, `resolveRecipe` | Versioned recipe v1 (parameters, steps, conditions) |
| `isGnoAddress`, `isRealmPath` | Bech32 checksum and conservative realm-path syntax |
| `matchReviewedCalls` | Ordered, exact comparison of reviewed `MsgCall` fields |

**Scope.** Validation checks structure only. A valid manifest is not a safety endorsement; publisher identity, source, adapters and on-chain state are verified elsewhere (see `@motive-gno/sdk`).

Node >= 20, ESM, TypeScript declarations included. MIT licensed. Author and maintainer: PAPITO.
