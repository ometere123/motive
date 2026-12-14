# Real Adena extension automation — attempt and blocker (2026-12-14)

Goal: drive the official Adena extension (v1.24.0, Chrome Web Store ID `oefglhbffgfkcpboeackfgdagmlnihnh`) in Playwright persistent Chromium with an isolated, separately funded testnet wallet (never the deployment wallet), and complete a bounded real Onyx transaction.

Done (real):
- Official extension downloaded from the Chrome Web Store update endpoint, unpacked in a private directory, loaded by Playwright persistent context under xvfb. Extension service worker starts.
- Isolated wallet `g1ss30m4grvuhyg9jgsh7aqv2ejd3jt5s7g60rga` created in its own gnokey keybase, funded with 1.5 GNOT through the policy pipeline (receipt: `evidence/onyx/receipts/adena-test-funding.receipt.txt`), imported into Adena (derived address verified identical), wallet unlocked.
- `window.adena` is injected into the MOTIVE page; `GetAccount` honestly returns `NOT_CONNECTED` before approval.

Blocked (exact technical blocker):
- `AddEstablish` (and therefore every later call: AddNetwork, SwitchNetwork, DoContract) never resolves. Adena 1.24 routes dApp approvals through `chrome.sidePanel` (`ADENA_OPEN_SIDE_PANEL`; `chrome.sidePanel.getOptions()` → `{enabled:true,path:"sidepanel.html"}`) instead of a popup window. The side panel is a browser-UI surface: `chrome.sidePanel.open()` needs a trusted user gesture in the browser process and the side panel is not exposed as a Playwright page/target. Under Playwright/xvfb no approval UI target ever appears (observed page list: only `about:blank` and the dApp tab, even after a CDP-click gesture). Opening `sidepanel.html` or `popup.html` manually in a tab shows the Account screen and does not carry the pending request, so no Approve/Reject click is possible.
- Constructing approval URLs by hand (`popup.html#/approve/wallet/transaction?key=…&data=…`) would bypass the extension's own request handoff and would not be genuine dApp-originated evidence, so it was not used.

Consequence: no wallet-signed Onyx transaction from Adena is claimed. Rows F08/U08 remain PARTIAL: MOTIVE's request builder, account/chain guard, rejection-vs-interruption handling and handoff are unit-tested against the Adena API shape, and the signer path is proven separately with real gnokey transactions. No mocked evidence is presented as wallet proof.
