#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
tools_dir="${MOTIVE_TOOLS_DIR:-$root/.tools}"
[[ "$tools_dir" == "$root/.tools" ]] || { echo 'txinspect module expects the repository .tools path' >&2; exit 1; }
[[ "$(git -C "$tools_dir/gno" rev-parse HEAD)" == '296f29ac3a70e2110bdc84c0975aa43625b31132' ]] || { echo 'Gno source pin mismatch' >&2; exit 1; }
export PATH="$tools_dir/go/bin:$PATH"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
(cd "$root/tools/txinspect" && go build -o "$tmp/txinspect" .)
for mode in fail success; do
 "$tmp/txinspect" "$root/evidence/dokimi-local/$mode-tx.json" > "$tmp/$mode"
 expected=$(sed -n 's/^TX HASH:[[:space:]]*//p' "$root/evidence/dokimi-local/$mode-result.txt")
 actual=$(sed -n 's/^hash_base64=//p' "$tmp/$mode")
 [[ -n "$expected" && "$actual" == "$expected" ]] || { echo "$mode hash mismatch" >&2; exit 1; }
 printf '%s hash matches captured local node result: %s\n' "$mode" "$actual"
done
python3 - "$root/evidence/dokimi-local/success-tx.json" "$tmp/modified.json" <<'PY'
import json,sys
x=json.load(open(sys.argv[1]));x['fee']['gas_fee']='35001ugnot';json.dump(x,open(sys.argv[2],'w'))
PY
"$tmp/txinspect" "$tmp/modified.json" > "$tmp/modified"
[[ "$(sed -n 's/^hash_base64=//p' "$tmp/modified")" != "$(sed -n 's/^hash_base64=//p' "$tmp/success")" ]] || { echo 'modified transaction retained hash' >&2; exit 1; }
printf '{invalid' > "$tmp/invalid.json"
if "$tmp/txinspect" "$tmp/invalid.json" > /dev/null 2>&1; then echo 'invalid JSON accepted' >&2; exit 1; fi
python3 - "$root/evidence/mainnet-public-block.json" "$tmp/public-tx.b64" <<'PY'
import json,sys
x=json.load(open(sys.argv[1]));open(sys.argv[2],'w').write(x['result']['block']['data']['txs'][0])
PY
"$tmp/txinspect" --decode-base64 "$tmp/public-tx.b64" > "$tmp/public-decoded.json"
python3 - "$tmp/public-decoded.json" <<'PY'
import json,sys
x=json.load(open(sys.argv[1]));assert x['hashBase64']=='kzI3sS7XvNzlFPv5sqvTxt7OrXpe8ALWSy+uvAZIfuo='
assert x['transaction']['msg'][0]['@type']=='/bank.MsgSend'
assert 'not verified' in x['limitation']
PY
printf 'PASS: decoded captured third-party public block bytes; this is not a MOTIVE transaction.\n'
printf 'PASS: Amino transaction hash comparison only; signature, inclusion and outcome are not verified.\n'

go -C "$root/tools/txinspect" build -o "$tmp/txverify" ./cmd/txverify
python3 - "$root/evidence/dokimi-local/success-tx.json" "$tmp/approved.json" <<'PYAPPROVED'
import json, sys
with open(sys.argv[1]) as source:
    tx = json.load(source)
tx['signatures'] = None
with open(sys.argv[2], 'w') as target:
    json.dump(tx, target)
PYAPPROVED
signer=g104eg0rfq5lguumljngzkstwzmqvglcp2c9gg3r
signed="$root/evidence/dokimi-local/success-tx.json"
"$tmp/txverify" -chain dev -account 0 -sequence 5 -signer "$signer" "$tmp/approved.json" "$signed"
for chain in onyx-1 gnoland-1; do
 if "$tmp/txverify" -chain "$chain" -account 0 -sequence 5 -signer "$signer" "$tmp/approved.json" "$signed"; then exit 1; fi
done
