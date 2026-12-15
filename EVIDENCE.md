# Evidence index

**Current release evidence:** [submission/](submission/) (receipts, judge guide, limitations), [Proof page](https://motive-hackathon.vercel.app/proof), `evidence/fresh/*-production-2026-12-15.log` (browser suites against the deployed site), `evidence/cli/` (CLI executions), `evidence/adena/` (real Adena run, block 1865115), `evidence/fresh/equivalent-comparison.md`, `evidence/coverage-2026-12-15.json`.

[Feasibility, network observations, local transaction results, cost and limits](evidence/spike.md). [Acceptance inventory](PROGRESS.md). [Local Dokimi and WUGNOT results](evidence/local-dokimi-test.txt), [signed local composition](evidence/dokimi-local/), [local WUGNOT results](evidence/local-wugnot-test.txt) and [signed local transactions](evidence/wugnot-local/). [Responsive screenshots](evidence/screenshots/) are emulated, not physical-device evidence. The automated browser flow uses mocked RPC.

[Onyx guard verification](evidence/onyx-verification.json) · [submission](evidence/onyx-outcomes-submit.json) · [GPAS](evidence/onyx-active-outcomes-gpas.html). The guard consumed 5,446,868 delivery gas. The observed balance fell by 1.2278 GNOT including the 0.2 fee. No cross-app Onyx or mainnet execution is established.

[Live public browser check](evidence/public-review.txt) · [390px review](evidence/public-review-390.png). Reproduce with CHROMIUM_PATH=/usr/bin/chromium node scripts/browser-live.mjs. The check loads an unsigned review and restores only draft inputs offline. [Compiler benchmark](evidence/compiler-benchmark.json) uses synthetic inputs. Run make benchmark, make evidence and make verify-onyx. The mainnet status check exits nonzero until deployment evidence exists.

[Third-party public block observation](evidence/mainnet-public-observation.json) tests the read path only; it is not a MOTIVE transaction, inclusion proof, or verified receipt.

Desktop check on 2026-12-14 used the live [unsigned review](evidence/onyx-unsigned-review.json). The historical review is expired. The verifier rejected a different payment review paired with the real Onyx guard deployment at block 1859104 with “signed messages, fees, or memo differ from approval”. [TypeScript checks](evidence/typescript-checks.txt) include expiry, state changes, nonce, fee and reordered-message cases. No personal signing or submission was performed.

[Live Onyx imported interface and manifest test](evidence/public-interface.txt), [mobile screenshot](evidence/profile-import-390.png). A locally authored manifest opened a protected review on the public frontend. No independent publication or execution is claimed.

[Local production compiler workflows](evidence/local-compiled-workflows.txt). scripts/verify-owner-packages-local.sh signs the browser compiler output in the dev domain with a disposable signer. The first four-recipient simulation [exceeded 50M gas](evidence/local-team-out-of-gas.txt). With a 90M limit for three or four recipients, four native transfers plus WUGNOT and reserve check used 63,628,308 gas and 204,300 ugnot including storage, excluding principal. Dokimi registration and WUGNOT used 24,370,614 gas and 615,200 ugnot excluding principal. Local state supplied zero starting recipient balances. The public read workflow requires existing accounts. These local measurements cannot predict public costs.

## Historical walkthrough (superseded)
The items below describe the earlier 2026-12-14 build and are kept as history only. Current evidence: `submission/EVIDENCE.md`, `demo/motive-final-demo.webm`, `evidence/fresh/*production*`.

## Public walkthrough (historical)

The [recording](https://motive-hackathon.vercel.app/walkthrough.mp4) used Chromium at 1280 × 800 on the public application at 714b32c. See scripts/record-demo.mjs. The static [judge page](https://motive-hackathon.vercel.app/verify.html) links to a git archive of that checkpoint, including screenshots, independent verifier and evidence. The archive deliberately excludes the later video and its own download. Reproduce with git archive --format=zip --prefix=motive-714b32c/ -o /tmp/source.zip 714b32c. The default GitHub branch and visibility settings require repository administration permissions unavailable to the integration.

[Two distinct disposable registry signers](evidence/dev-manifest-signers.txt) published the same bytes on dev. The host decoder accepted only the entry whose caller matched the publisher in the payload. Both identities were controlled by the test harness. This does not establish independent publisher adoption. Reproduce with make verify-registry-local. [Native limits](evidence/native-registry-check.txt) cover maximum bytes, oversized payload, invalid IDs, list ranges and total capacity. [Public four-recipient form](evidence/public-team-browser.txt) checked reorder, saved draft restoration and document width in Chromium at nine sizes and both themes on build 099cc4d. No signing occurred.
