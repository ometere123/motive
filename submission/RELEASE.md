# Release identification

- **Release (deployed) commit:** d903e4cbde7e0c279cc29b4a21c019e93d3d3461 — GitHub Actions: success (https://github.com/ometere123/motive/actions/runs/49580122234; 3 jobs: typescript-and-packages, local-chain, browser).
- Final documentation head 46c10d5 also passed CI. Later commits only add documentation, evidence logs, test-harness fixes and the submission package; no application source changed after the deployed commit (verify: `git diff d903e4c HEAD -- src packages contracts`).
- **Production deployment:** `dpl_Fi8VBYVSCQ4qMaZpdFmdyBrgfe2D`, project `motive-hackathon` (`prj_mnuGi04u6MFFLtGcDnth72dEZUem`), target production, state READY, aliased to https://motive-hackathon.vercel.app, built from the commit above.
- Production checks (2026-12-15, evidence/fresh/*-production-2026-12-15.log): guest 9, review 7, manifest 15, publisher 7, wallet 19, composer 12, recipe-registry 3, registry-live 4, a11y 25, controls 6, interface 10, workspace 5, ui 237 (9 viewports) checks, all PASS; fresh browser contexts, live Onyx data. CSP: script-src 'self'; frame-ancestors none; X-Frame-Options DENY. Public bundle scanned: no signing, passphrase or key code. (The a11y/ui harness injects axe-core inline and therefore runs with a test-context CSP bypass; the site's CSP is unchanged.)
- **npm:** @motive-gno/schema, sdk, cli, create-app @ 0.4.0 (MIT, author PAPITO) — verified from the registry in a clean directory: evidence/fresh/npm-0.4.0-clean-install.txt.
- **Budget:** canonical deployer balance 276,313,700 ugnot (re-verified); spent 23,686,300; remaining authorized 5,085,900 ugnot. Mainnet untouched.
- **Package SDK tests:** 188 unit tests; typecheck clean.
