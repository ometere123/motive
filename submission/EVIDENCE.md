# Evidence — real Onyx transactions

Every row is re-checked live on the Proof screen. Explorer link = public node block. `expected` is the verdict MOTIVE claims; failed rows are deliberate (guard rejection).

| Item | Expected | Height | Hash | Block |
|---|---|---|---|---|
| Deploy outcomes guard | success | 1862949 | `Vwu1vVB5bI06ZZJkE9wFAs8gZr27++jO3U0caDVCe44=` | [block](https://rpc.onyx.testnets.gno.land/block?height=1862949) |
| Deploy registry | success | 1862953 | `DiO6rG6fUGpO1CjvXFG0fob5qmJk4FAAD1Lh5Ft9pBY=` | [block](https://rpc.onyx.testnets.gno.land/block?height=1862953) |
| Deploy Dokimi guard | success | 1862955 | `IHLCcd1FoA3sq3a7bRS86Vk9slDMRwZOVb7J9krK9p8=` | [block](https://rpc.onyx.testnets.gno.land/block?height=1862955) |
| Registry publish + failing deadline guard | failure | 1862982 | `aG3ilxFkREDIxhbDhpuflreXHfDNhNqURDrgkr8Arl8=` | [block](https://rpc.onyx.testnets.gno.land/block?height=1862982) |
| Corrected: registry publish + passing guard | success | 1862989 | `cPfoL78Vc+APMbN9lpOLBk/rDxO2ulIQSRAobGWik+0=` | [block](https://rpc.onyx.testnets.gno.land/block?height=1862989) |
| Native payment + failing balance guard | failure | 1863009 | `cubn5LwiyLdBHI0AmoTpCwnkAyl822zfUsyawAu6Qhs=` | [block](https://rpc.onyx.testnets.gno.land/block?height=1863009) |
| Corrected native payment | success | 1863013 | `t53GWDgL2VHLAUAkydGYvUYTG0kj2mG2Wt5tGI8CrKY=` | [block](https://rpc.onyx.testnets.gno.land/block?height=1863013) |
| Dokimi + WUGNOT with wrong final guard | failure | 1863170 | `AMm3nH+TT7alcRMGOYbSDba3RQX6hgcziRsN8caxAfE=` | [block](https://rpc.onyx.testnets.gno.land/block?height=1863170) |
| Corrected Dokimi + WUGNOT composition | success | 1863176 | `O9/KVIuUGsMsMN86mANCJe6lWjfxRixG2gXU4d957yg=` | [block](https://rpc.onyx.testnets.gno.land/block?height=1863176) |
| Two-recipient payment, wrong final guard | failure | 1863697 | `p9EUtnoOEf4Q1kxwHHMTU4biLOrp7ls0huG+v3Yb2tU=` | [block](https://rpc.onyx.testnets.gno.land/block?height=1863697) |
| Corrected two-recipient payment | success | 1863701 | `VII2XxbIglZPLwRTVtzEVFS7jhMLzGRRoyttRROS1Vg=` | [block](https://rpc.onyx.testnets.gno.land/block?height=1863701) |
| Baseline: payment as its own transaction | success | 1864742 | `ySEyyfnv9AX8pxu4d3+2ntaNhHM297MnM3ZWcfb+LSk=` | [block](https://rpc.onyx.testnets.gno.land/block?height=1864742) |
| Baseline: balance assertion as a separate transaction | failure | 1864747 | `1fVF2GyT1G2QvPS5LWxzNdrdzWptBbNNG6N8jIrc7rU=` | [block](https://rpc.onyx.testnets.gno.land/block?height=1864747) |
| Real Adena wallet execution (7 messages) | success | 1865115 | `e75dd387052be4797360f29cc20057cd0befe145e5faecc3e81c2e6d9e516af8` | [block](https://rpc.onyx.testnets.gno.land/block?height=1865115) |
| Registry: recipe published (wrap-and-pay v1) | success | 1865787 | `Zp2pRSqeQURJa/ZXvTyigb9NfLoyJF95C9wbkkEKaXc=` | [block](https://rpc.onyx.testnets.gno.land/block?height=1865787) |
| Registry: fork with parent digest | success | 1865815 | `S0/mqH3T1gifTFP2CuxoSnW+LOE4ICLnNEcXMnqMyBE=` | [block](https://rpc.onyx.testnets.gno.land/block?height=1865815) |
| Registry: version deprecated by its publisher | success | 1865823 | `aYY7YulRxkDKCb7N6Q1IY/XMUV035v7vAEQrwFzSr3Q=` | [block](https://rpc.onyx.testnets.gno.land/block?height=1865823) |
| CLI execution of registry recipe wrap-and-pay v1 (run 1: wrap 2500, pay 1500) | success | 1880565 | `Kyo0aThchZrkiFIU2CuMD8gyMiAquB7Di8etOvXSJM4=` | [block](https://rpc.onyx.testnets.gno.land/block?height=1880565) |
| CLI execution of registry recipe wrap-and-pay v1 (run 2: wrap 3100, pay 1700) | success | 1880576 | `k4UnKDAgIb3AB88Noy+0lDMpvVB2q85NYohsR6QsVTA=` | [block](https://rpc.onyx.testnets.gno.land/block?height=1880576) |
| Equivalent operations, ATOMIC: deposit + send + wrong final guard | failure | 1880617 | `JkVFu1VHimsoL6qqLihUWsh+Tkv/ljDrafjtQYBJXK0=` | [block](https://rpc.onyx.testnets.gno.land/block?height=1880617) |
| Equivalent operations, SEQUENTIAL 1/3: deposit | success | 1880618 | `fZDPmmcK/xxSRO7AhwzG9OjasfqNdzShGnjSQoSCyyg=` | [block](https://rpc.onyx.testnets.gno.land/block?height=1880618) |
| Equivalent operations, SEQUENTIAL 2/3: send | success | 1880619 | `pv9KvnWMdboGIdtYDOZBT+qzOH9ixAPqqJ2JuB6t4VY=` | [block](https://rpc.onyx.testnets.gno.land/block?height=1880619) |
| Equivalent operations, SEQUENTIAL 3/3: the same wrong assertion | failure | 1880620 | `ICAgDxvlaZKuALCWbuhLiaUZJ7y/+SzDG7Wnr98R0rM=` | [block](https://rpc.onyx.testnets.gno.land/block?height=1880620) |

Realms (Gnoweb):
- [outcomes/v1](https://gnoweb.onyx.testnets.gno.land/r/g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er/motive/outcomes/v1) — GPAS `passed` ([status](https://gpas.onyx.testnets.gno.land/?path=gno.land/r/g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er/motive/outcomes/v1), re-checked 2026-12-15)
- [dokimioutcomes/v1](https://gnoweb.onyx.testnets.gno.land/r/g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er/motive/dokimioutcomes/v1) — GPAS `passed` ([status](https://gpas.onyx.testnets.gno.land/?path=gno.land/r/g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er/motive/dokimioutcomes/v1), re-checked 2026-12-15)
- [registry/v1](https://gnoweb.onyx.testnets.gno.land/r/g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er/motive/registry/v1) — GPAS `passed` ([status](https://gpas.onyx.testnets.gno.land/?path=gno.land/r/g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er/motive/registry/v1), re-checked 2026-12-15)

Real wallet (Adena) execution: block 1865115, 7 messages, wallet fee 34,040 ugnot, first request rejected in the wallet; run notes in `evidence/adena/README.md` (popup mode and RPC adjustments used by the harness are disclosed there).

CLI executions without the frontend: `evidence/cli/run1`, `run2` (registry recipe wrap-and-pay v1 with changed inputs).
Equivalent atomic vs sequential comparison: `evidence/fresh/equivalent-comparison.md`.
