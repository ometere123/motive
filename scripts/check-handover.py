#!/usr/bin/env python3
"""Offline packaging check only. No network, wallet, key access or broadcast."""
import hashlib, json, pathlib, re
root=pathlib.Path(__file__).resolve().parent.parent
manifest=json.loads((root/'HANDOVER-MANIFEST.json').read_text())
for entry in manifest['files']:
    rel=pathlib.PurePosixPath(entry['path'])
    assert not rel.is_absolute() and '..' not in rel.parts
    data=(root/rel).read_bytes()
    assert len(data)==entry['size'] and hashlib.sha256(data).hexdigest()==entry['sha256'], f'changed: {rel}'
ids=re.findall(r'^\| ([A-Z][0-9]{2}) \|', (root/'PROGRESS.md').read_text(),re.M)
original=re.findall(r'^\| ([A-Z][0-9]{2}) \|', (root/'specifications/MOTIVE_Implementation_Requirements.md').read_text(),re.M)
assert len(ids)==len(set(ids))==91 and set(ids)==set(original)
assert len(list((root/'specifications').iterdir()))==7
cfg=json.loads((root/'deployment/canonical.json').read_text())
assert cfg['canonicalAddress'] is None and not cfg['mainnetAuthorized']
assert int(cfg['budgetUgnot']['aggregateAuthorized'])-int(cfg['budgetUgnot']['historicalObservedDebit'])==int(cfg['budgetUgnot']['remainingUpperBound'])
assert not (root/'scripts/sign-onyx-batch.py').exists() and not (root/'scripts/owner-onyx-simulate.py').exists()
assert not (root/'history.bundle').exists()
print(f"PASS: {len(manifest['files'])} file digests, seven specifications, 91 acceptance IDs, unconfigured canonical identity. Packaging integrity only, not engineering verification.")
