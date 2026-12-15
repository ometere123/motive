# Design notes

The shell (redesigned 2026-12-15) uses near-black ink (`#12141c`), warm paper (`#f6f4ef`), one violet accent (`#5a3df0`) and a signal-orange dot (`#ff6a3d`); there is no green. Status colours: confirmed blue, warning amber, failure red, always paired with text. See DESIGN_REVIEW.md.

Screenshots under `evidence/screenshots` are browser emulation at 390, 820 and 1440 CSS pixels, in both themes. They are not physical-device or functional execution evidence. `scripts/e2e.sh` tests nine widths using mocked RPC; set `CHROMIUM_PATH` for an installed local Chromium or install Playwright's pinned Chromium. It includes a local manifest preview using mocked RPC; it does not test a real mobile wallet, browser zoom, every route or screen reader behavior.
