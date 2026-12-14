# Build a MOTIVE mini-app

Use Node 24 and npm ci. Copy [the unpublished sample](examples/apps/wrap.json), set your own public publisher, app ID, version and description. Choose one realm and network. Keep only realm-render for other realms. The reviewed wugnot-wrap-v1 action can only open the Onyx WUGNOT composer with empty inputs. The host supplies all wallet, recipient, fee and outcome fields. Unknown actions have no privileges.

Run `node scripts/motive.mjs validate --kind manifest --file examples/apps/wrap.json`. Load the file in Apps under Preview a manifest. The preview trusts no publisher claim. Installation stores the version on the device and never sends coins. Namespace, chain, ID and version collisions are rejected. Use Apps → Publisher studio to check the active registry and target before exporting a publication. Registration has not yet been demonstrated on the public chain.

## Independent read client

Run this ES module from the checkout. No React, server or wallet is required.

```js
import {readFileSync} from 'node:fs';
import {parseDocument,manifestSchema,getRealmFunctions,interfaces,renderRealm} from './packages/core/index.ts';
const app=manifestSchema.parse(parseDocument(readFileSync('examples/apps/wrap.json','utf8')));
console.log(interfaces(await getRealmFunctions(app.network,app.realm)));
console.log(await renderRealm(app.network,app.realm));
```

The registry accepts at most 8192 payload bytes. Version numbers advance by one. The host hashes the normalized schema output encoded as compact UTF-8 JSON. Results from registryPage are checked against entry identity and digest. A valid record is not a safety endorsement. General recipe validation currently checks structure and references. The protected review CLI consumes the narrower payment intent. See [signing and reconciliation](README.md).
