# @motive-gno/create-app

Scaffold an independent MOTIVE-compatible mini-app: a validated `manifest.json`, a sample `recipe.json` and a `check.mjs` that prints the registry digest using the same engine as the MOTIVE host.

```sh
npm create @motive-gno/app my-app -- --id my-app --publisher g1... --realm gno.land/r/gnoland/wugnot
# equivalent: npx @motive-gno/create-app my-app --id my-app --publisher g1... --realm gno.land/r/...
cd my-app && npm install && npm run check
```

Options: `--id` (lowercase, digits, hyphens), `--publisher` (checksummed `g1...` address), `--realm` (`gno.land/r/...`), `--name`, `--network onyx-1|gnoland-1`. Refuses non-empty directories; generated JSON is validated against the real schemas before anything is written. The scaffold contains no keys, wallet or deployment code. A manifest grants no authority: MOTIVE supplies wallet, recipients, fees and review.

Node >= 20. MIT licensed. Author and maintainer: PAPITO.
