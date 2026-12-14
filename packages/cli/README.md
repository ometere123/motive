# @motive-gno/cli

Command-line discovery, inspection, validation, plan building and receipt verification for Gno.land, using the same engine (`@motive-gno/sdk`) as the MOTIVE app. Read-only: it never holds keys, signs or broadcasts.

```sh
npm install -g @motive-gno/cli        # or: npx @motive-gno/cli doctor --network onyx-1
motive doctor --network onyx-1
motive discover --network gnoland-1 --out paths.json
motive inspect gno.land/r/gnoland/wugnot --network gnoland-1
motive validate --kind manifest --file manifest.json
motive plan --file plan-input.json --out plan.json          # unsigned protected plan + digest
motive observe --network onyx-1 --height 123 --hash <txhash> --out observation.json
motive verify --plan plan.json --decoded decoded-tx.json --observation observation.json
motive deployment --file deployment/canonical.json --network onyx-1   # fails closed until active
```

Exit code is `0` only on success (`verify` exits `0` only for verdict `confirmed`). Output files are created exclusively and never overwritten. Inputs are size-bounded.

Node >= 20. MIT licensed. Author and maintainer: PAPITO.

## 0.2.0
`motive registry --file deployment/canonical.json [--start n]` lists apps published to the active Onyx registry after verifying each entry's digest, publisher identity and schema.
