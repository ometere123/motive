#!/usr/bin/env python3
"""Independent (non-TypeScript) check of vectors/plan-digests.json: canonical JSON + SHA-256."""
import json, hashlib, sys
def canon(v):
    if v is None or isinstance(v, (bool, str)): return json.dumps(v, ensure_ascii=False)
    if isinstance(v, int): return json.dumps(v)
    if isinstance(v, list): return '[' + ','.join(canon(x) for x in v) + ']'
    if isinstance(v, dict): return '{' + ','.join(json.dumps(k, ensure_ascii=False) + ':' + canon(v[k]) for k in sorted(v)) + '}'
    raise TypeError(type(v))
data = json.load(open(sys.argv[1] if len(sys.argv) > 1 else 'vectors/plan-digests.json', encoding='utf-8'))
bad = 0; seen = {}
for v in data['vectors']:
    d = hashlib.sha256(canon(v['body']).encode('utf-8')).hexdigest()
    ok = d == v['digest']; bad += not ok; seen[v['name']] = d
    print(('PASS ' if ok else 'FAIL ') + v['name'], d[:16])
distinct = len(set(seen.values())) == len(seen)
print(('PASS ' if distinct else 'FAIL ') + 'every vector has a distinct digest (network, signer, fee, order and content all bind)')
sys.exit(1 if bad or not distinct else 0)
