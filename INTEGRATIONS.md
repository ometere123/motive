# Integration evidence • 14 December 2026

[Onyx path snapshot](evidence/onyx-path-snapshot.json) contains 4,061 distinct realm paths. This is a bounded public response, not a project or active application count. [Interface snapshot](evidence/onyx-interface-snapshot.json) records live function metadata and Render response lengths observed after a status read at block 1859777. Subsequent reads can cross heights. A nonempty response alone does not establish a supported write, reviewed version or safe composition.

| Project or path | Observed on Onyx | Host capability | Write evidence |
|---|---|---|---|
| MOTIVE outcomes v1 | GPAS passed, qfile matches, six functions | Review and deployment verifier | Owner upload confirmed, no public protected workflow |
| MOTIVE registry and Dokimi guard | Pending signature | Gated registry reader and composer | Local deployment and two test publishers |
| WUGNOT | Realm render, balance, interface and source reads | Account and declarative wrap review | Local signed deposit with native transfers or Dokimi |
| Dokimi v1 | Count, interface and selected sources | Fixed count read and guarded registration form | Local signed registration plus wrap |
| demo/profile | Published function metadata | Generated forms and local type checks | No write adapter |
| GnoSwap router | Render, ExactOutSingleSwapRoute and DrySwapRoute metadata. Router v2 returned function metadata but Render failed | Generic inspector | No verified liquidity, quote, implementation binding, allowance lifecycle or safe transfer route. No swap offered |
| memba_appstore_v3 | Two observed path variants with Render and function metadata | Generic inspector, no affiliation or verified project ownership | No registration, curation or fee action attempted |
| realmflow2 | Render and function metadata | Generic inspector | No write interaction |

## Reproduce

Run `node scripts/motive.mjs discover --network onyx-1 --out /tmp/motive-paths.json`. Inspect one path with `node scripts/motive.mjs inspect gno.land/r/gnoswap/router --network onyx-1`. In Apps, paste a path from the snapshot into Realm path and choose Inspect realm. Run `CHROMIUM_PATH=/usr/bin/chromium node scripts/interface-live.mjs` to test the imported profile and local WUGNOT manifest against the public build.

## Comparisons with inspected sources

Memba OS is an established workspace and App Store. Its [September audit](https://github.com/samouraiworld/memba/blob/main/docs/design/os-app-store-audit-and-plan-2026-09-28.md) describes a registry, publisher and curation flows. Its [EcosystemDirectory](https://github.com/samouraiworld/memba/blob/main/frontend/src/components/appstore/EcosystemDirectory.tsx#L48-L50) opens project, realm and source URLs in new tabs. This observation applies to that component only. MOTIVE [imports live metadata](evidence/profile-import-390.png) and [runs an unpublished manifest through a live review](evidence/public-interface.txt) inside the host. Independent on-chain publication is outstanding. No claim of first super-app, affiliation or entrant status.

In the inspected RealmFlow [App.tsx](https://github.com/HaeunJang271/RealmFlow/blob/main/src/App.tsx#L145-L149), runAll awaits individual steps and the expected-text assertion uses includes on the frontend. The [Adena helper](https://github.com/HaeunJang271/RealmFlow/blob/main/src/lib/gno/adena.ts#L13) sends one call per invocation. MOTIVE's [local failed and corrected Dokimi transactions](evidence/dokimi-local/) put both independent writes and terminating assertions into one signed transaction. A failed final assertion reverted the application mutations. Ante costs and sequence are separate. This comparison concerns the inspected code and local VM evidence only.

## Source fingerprints

SHA-256 of the inspected main-branch files, retrieved 2026-12-14. These are source comparisons, with no third-party frontend code bundled.

| File | SHA-256 |
|---|---|
| Memba EcosystemDirectory.tsx | 63b77c655a079cb34178d73f83b5b8f2282d07842a489c61ad16bca3bbf823d5 |
| Memba September audit | 7ca50457842cb0b9e147f8fad9f736e0b4912ee8c0157f1465db4021eee7ac79 |
| RealmFlow App.tsx | 239f7af2e20284c6e499d8bcf88de8247b7d748ad61b47771f72509a8104349c |
| RealmFlow adena.ts | b7ee8496962faa1eb3b04819ca4542b575790455a394a41a9afa311647dc1a63 |

## Coverage attained (2026-12-15, `evidence/coverage-2026-12-15.json`)
| Tier | Count |
|---|---|
| Raw packages on Onyx (qpaths) | 4,285 |
| Distinct namespaces (project proxy) | 1,159 |
| Sampled (one realm per namespace, first 250) | 250 |
| …Render readable | 222 |
| …export callable functions (generated forms only, no write attempted) | 248 (221 also render) |
| Verified-active with GPAS evidence | 3 (MOTIVE guards and registry) |
| Reviewed, executed write paths (tested writes) | 4 realms: WUGNOT, Dokimi, MOTIVE guards, MOTIVE registry |
| Rich independent mini-apps | 1 published by an independent account (+ recipe and fork entries) |
| Distinct protected workflows executed | 3: wrap+pay, Dokimi+WUGNOT, registry publish; plus CLI recipe runs |
Stretch targets (20–30 tested interactive realms, 5–8 rich independent apps) were **not** attained; GnoSwap remains unsupported.
