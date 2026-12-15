# Design review against the binding UX specification (U09)

Method: the reference repositories (TALLY, ASSAY) were reviewed from the commits cited in `specifications/MOTIVE_Design_and_UX.md` (source review, no copied branding, colours or text). The MOTIVE build was then captured on real Chromium viewports at 1440 px and 390 px (`scripts/capture-screens.mjs`, files in `evidence/screens/`) and checked by automated suites at 320, 390, 768 and 1440 px in light and dark themes (`scripts/e2e-ui.mjs`: 234 checks, no horizontal overflow, no axe violations; `scripts/e2e-a11y.mjs`). This is not a physical-device review.

| Pattern from the references | MOTIVE implementation | Evidence |
|---|---|---|
| Persistent labelled desktop navigation, mobile navigation, account and network affordances (TALLY Shell) | Left rail with Home, Apps, Compose, Activity, Proof, Account; bottom dock on phones; network selector and live block status in the header | `desktop-home.png`, `phone-home.png` |
| One dominant answer per screen, clear verdicts (TALLY home, ASSAY hero) | Compose review leads with the required WUGNOT units and the maximum debit; Proof leads with a verdict per item | `desktop-review.png`, `phone-review.png`, `desktop-proof.png` |
| Safe-area dock with a raised central action (ASSAY tabs) | Phone dock with Compose as the central action | `phone-home.png` |
| Reusable cards, pills, buttons with touch-sized targets (ASSAY ui) | 44 px minimum controls, shared card/button styles, visible focus ring | e2e-ui.mjs, e2e-controls.mjs (80 controls, none inert) |
| Meaningful loading, empty and error states with provenance | Every live read states network, block and that it is an observation, not verification; empty states point to a next step | review panel text, Proof "Current-state observation" |
| Balance privacy | Balance hide toggle on Account | e2e-ui.mjs |

Review step order (ASSAY-style steps): Compose form, Review (atomicity, enforcement tier, approval scope, preflight provenance), Authorize in your own wallet, Proof (receipt reconciliation by hash). Each step names what it does not do (no keys held, no simulation claimed, a preview is not a receipt).

Known gaps: the review panel is long on a phone because it prints every guard call and the exact address strings; a condensed summary with a disclosure for the full call list would be a reasonable next refinement. No physical-device test was run.
