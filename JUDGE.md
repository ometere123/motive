# Judge verification (Onyx testnet, onyx-1)

Start with [submission/JUDGE-GUIDE.md](submission/JUDGE-GUIDE.md) and [submission/EVIDENCE.md](submission/EVIDENCE.md).

- **Live app:** https://motive-hackathon.vercel.app · **repo:** https://github.com/ometere123/motive
- Deployer `g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er`; packages `…/motive/{outcomes,dokimioutcomes,registry}/v1`, GPAS passed (re-checked 2026-12-15).
- Proof page re-verifies 23 real Onyx transactions (rollbacks and corrected successes, real Adena execution at block 1865115, registry publish/fork/deprecate, two CLI executions, equivalent atomic-vs-sequential comparison).
- Demo: `demo/motive-final-demo.webm` (recorded against the production deployment). Screenshots: `submission/screenshots/`.
- Mainnet: not deployed, not claimed. Limitations: [submission/LIMITATIONS.md](submission/LIMITATIONS.md).
