# @motive-gno/sdk

Developer SDK for Gno.land integrations built by [MOTIVE](https://github.com/ometere123/motive): bounded read-only RPC client, protected transaction composition, a fail-closed deployment gate and transaction verification. The same code runs inside the MOTIVE app and CLI. It contains **no key handling, signing or broadcast**.

```sh
npm install @motive-gno/sdk
```

## Protected composition

```ts
import {composePlan, verifyAgainstPlan} from '@motive-gno/sdk';

const plan = await composePlan({
  network: 'onyx-1',
  signer, guard,                                   // guard = reviewed assertion realm path
  before: [{func: 'AssertNativeExact', args: [signer, recipient, '100']}],
  actions: [{'@type': '/bank.MsgSend', to_address: recipient, amount: '17ugnot'}],
  after:  [{func: 'AssertNativeExact', args: [signer, recipient, '117']}],
  fee: {gasWanted: '50000000', gasFeeUgnot: '100000'},
});
plan.tx;      // unsigned, ordered messages: guards bracket the actions in ONE transaction
plan.digest;  // SHA-256 of the canonical plan (network, signer, ordered messages, fee, memo)
```

A plan always ends with a guard assertion, rejects actions that target the guard realm, and is deterministic. Enforcement is performed by the guard realm on chain; the SDK builds and checks messages and never asserts that a guard is deployed.

## Verification

```ts
const verdict = await verifyAgainstPlan(plan, decodedTx, observation);
// verdict.verdict: 'confirmed' | 'failed-on-chain' | 'mismatch' | 'wrong-network' | 'pending'
```

`decodedTx` comes from a transaction decoder and `observation` from `observeTransaction(network, height, hash)`. The comparison covers messages, order, fee, memo, signer and network. It does **not** prove signatures, inclusion or decoder honesty, and says so in `verdict.scope`.

## Deployment gate

```ts
import {loadDeployment} from '@motive-gno/sdk';
const deployment = loadDeployment(JSON.parse(canonicalJson), 'onyx-1'); // throws unless ACTIVE, non-historical, matching network
```

## Read client

`getStatus`, `discoverRealms`, `getRealmFunctions`, `renderRealm`, `getRealmSource`, `getNativeAccount`, `observeTransaction` use fixed public RPC origins, timeouts, bounded responses and no arbitrary `qeval`. Results are node observations, not proofs.

Also exported: everything from `@motive-gno/schema`, `interfaces`/`typedValue` (typed forms from `qfuncs`), `manifestDigest`, `compareDecodedTransaction`, and the Onyx payment review compiler.

Node >= 20, ESM, TypeScript declarations included. MIT licensed. Author and maintainer: PAPITO.

## 0.2.0
- `signWithAdena`, `toAdenaRequest`: user-wallet boundary. Refuses unless the wallet account equals the reviewed signer and the wallet is on `onyx-1`; sends the reviewed messages unchanged and in order. Never holds keys.
- `encodeHandoff`, `decodeHandoff`: cross-device handoff of an unsigned intent in a URL fragment (strictly validated; tampered fragments return `undefined`).
- `registryPage`, `loadDeployment`: read the on-chain registry of the active Onyx deployment with per-entry digest and publisher checks.
