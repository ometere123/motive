# Design review against the binding UX specification (U09)

Method: the reference repositories (TALLY, ASSAY) were reviewed from the commits cited in `specifications/MOTIVE_Design_and_UX.md` (source review, no copied branding, colours or text). The MOTIVE build was then captured on real Chromium viewports at 1440 px and 390 px (`scripts/capture-screens.mjs`, files in `evidence/screens/`) and checked by automated suites at 320, 390, 768 and 1440 px in light and dark themes (`scripts/e2e-ui.mjs`: 234 checks, no horizontal overflow, no axe violations; `scripts/e2e-a11y.mjs`). This is not a physical-device review.

| Pattern from the references | MOTIVE implementation | Evidence |
|---|---|---|
| Persistent labelled navigation, network and account affordances (TALLY Shell, Clearing site header) | Web-first sticky header: bracket mark, capsule navigation (Home, Apps, Compose, Activity, Proof, Account), network selector and live block status; bottom dock on phones | `desktop-home.png`, `phone-home.png` |
| One dominant answer per screen, clear verdicts (TALLY home, ASSAY hero) | Compose review leads with the required WUGNOT units and the maximum debit; Proof leads with a verdict per item | `desktop-review.png`, `phone-review.png`, `desktop-proof.png` |
| Safe-area bottom dock on phones (ASSAY tabs) | Six-item dock with selected state and safe-area padding | `phone-home.png` |
| Reusable cards, pills, buttons with touch-sized targets (ASSAY ui) | 44 px minimum controls, shared card/button styles, visible focus ring | e2e-ui.mjs, e2e-controls.mjs (80 controls, none inert) |
| Meaningful loading, empty and error states with provenance | Every live read states network, block and that it is an observation, not verification; empty states point to a next step | review panel text, Proof "Current-state observation" |
| Balance privacy | Balance hide toggle on Account | e2e-ui.mjs |

Review step order (ASSAY-style steps): Compose form, Review (atomicity, enforcement tier, approval scope, preflight provenance), Authorize in your own wallet, Proof (receipt reconciliation by hash). Each step names what it does not do (no keys held, no simulation claimed, a preview is not a receipt).

Known gaps: the review panel is long on a phone because it prints every guard call and the exact address strings; a condensed summary with a disclosure for the full call list would be a reasonable next refinement. No physical-device test was run.

## Visual identity (redesign 2026-12-15, owner direction)
Web first, professional, no green. Structure follows the owner's TALLY and Clearing work (sticky header with capsule navigation, hard offset shadows, mono eyebrows with a striped bar, ink on warm paper) but the identity is MOTIVE's own: near-black ink, warm paper, one vivid violet accent and a small signal-orange dot, with the bracket `[ ]` as the motif because guards bracket the actions. The home hero is a diagram of a guarded transaction (guard, actions, guard) rather than a decorative graphic, and the Compose page carries a sticky "how it is protected" panel. Status colours avoid green: confirmed uses blue, warnings amber, failures red, always with text.
