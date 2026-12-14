# MOTIVE · DoraHacks draft

**Tagline** Discover Gno apps and check the outcome of a multi-app transaction on chain.

**Project** MOTIVE combines native realm views, versioned declarative mini-apps and an outcome composer. A transaction can check starting state, invoke independent applications as the original signer and end with assertions. On a disposable Gno chain we demonstrated a failed final assertion reverting Dokimi registration and WUGNOT deposit, then a corrected transaction committing. Fees and sequence may change even on failure. Onyx hosts the guard. The public interface supports live reads and unsigned reviews. Public protected execution and independent registry publication remain pending.

**Links** [App](https://motive-hackathon.vercel.app/) · [Source](https://github.com/ometere123/motive) (visibility pending) · [Onyx guard](https://onyx.testnets.gno.land/r/g19aucf2f4dxr3fzd5mypppdecyld9gnql8n0z3y/motive/outcomes/v1)

**Network** onyx-1, package `gno.land/r/g19aucf2f4dxr3fzd5mypppdecyld9gnql8n0z3y/motive/outcomes/v1`, block 1859104, hash `hSmkMVPMa7Texh9W2UMllk/GHbAGHV4APuTd7f90E6c=`. Run `make verify-onyx` after README setup. [Public verification and source archive](https://motive-hackathon.vercel.app/verify.html) · [83-second walkthrough](https://motive-hackathon.vercel.app/walkthrough.mp4). Mainnet path pending. Do not mark final submission complete.

## Three-minute recording

- 0:00–0:35 Open Apps, discover Onyx paths, inspect WUGNOT and pin the realm. Distinguish paths from supported apps.
- 0:35–1:05 Use the studio to export a manifest, load the file, install and request its view. Identify it as local.
- 1:05–1:40 Open Compose with the public deployment address. Enter 1000 ugnot. Explain the observed starting balance, deadline, deposit, final assertion and fee ceiling. Export the unsigned intent.
- 1:40–2:25 Show local Dokimi and WUGNOT signed transactions and state observations from evidence/dokimi-local. Compare failed and corrected runs. Mark the network visibly.
- 2:25–3:00 Load the guard in Activity, inspect the node result, show GPAS and run the verifier. State deployment gaps before ending.

Only the latest BUIDL is considered. Check [organizer notice](https://www.teapaw.org/_gnoland) before submitting. Preserve the deployment key across networks. Screening Dec 16 01:00 UTC, distribution by Dec 16 13:00 UTC, final Dec 18 01:00 UTC.
