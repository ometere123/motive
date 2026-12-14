#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"; tools_dir="${MOTIVE_TOOLS_DIR:-$root/.tools}"; gno_root="${GNOROOT:-$tools_dir/gno}"; key="$tools_dir/bin/gnokey"; dev="$tools_dir/bin/gnodev"; port=27660; tmp="$(mktemp -d)"
cleanup(){ if [[ -n "${node_pid:-}" ]]; then kill "$node_pid" 2>/dev/null || true; wait "$node_pid" 2>/dev/null || true; fi; rm -rf "$tmp"; }; trap cleanup EXIT
if curl -fsS --max-time 1 "http://127.0.0.1:$port/status" >/dev/null 2>&1; then echo 'local port occupied' >&2; exit 1; fi
printf '%s  %s\n' 877871b61380924179300d62091524574d52b3cb01e4f8dcfbfd951c1c99594c "$root/integration-sources/dokimi/r/dokimi.gno" | sha256sum -c - >/dev/null
printf '%s  %s\n' fb01506da4c2a507906f7697ef37213c13437a622c797e0bb70bcfa83d3bc4a1 "$root/integration-sources/dokimi/p/dokimi.gno" | sha256sum -c - >/dev/null
printf 'local-only-password\nlocal-only-password\n' | "$key" add -home "$tmp/keys" -insecure-password-stdin -nobackup localtest > "$tmp/keylog" 2>&1
addr=$("$key" list -home "$tmp/keys" | sed -n '/localtest/s/.*addr: \(g1[^ ]*\).*/\1/p'); [[ -n "$addr" ]]
(cd "$tmp" && exec "$dev" local -root "$gno_root" -home "$tmp/keys" -no-watch -no-web -node-rpc-listener "127.0.0.1:$port" -paths gno.land/r/gnoland/wugnot > "$tmp/node.log" 2>&1) & node_pid=$!
for i in $(seq 1 300); do if grep -q 'node is ready' "$tmp/node.log" && curl -fsS --max-time 1 "http://127.0.0.1:$port/status" > "$tmp/status" 2>/dev/null; then break; fi; sleep .1; done
python3 - "$tmp/status" <<'PY'
import json,sys
assert json.load(open(sys.argv[1]))['result']['node_info']['network']=='dev'
PY
query(){ "$key" query -remote "127.0.0.1:$port" "$@"; }
query vm/qeval -data "gno.land/r/gnoland/wugnot.BalanceOf(\"$addr\")" > "$tmp/bootstrap"; grep -q '(0 int64)' "$tmp/bootstrap"
addpkg(){ local dir="$1" path="$2"; if ! printf 'local-only-password\n' | "$key" maketx addpkg -home "$tmp/keys" -insecure-password-stdin -remote "127.0.0.1:$port" -chainid dev -simulate skip -gas-fee 200000ugnot -gas-wanted 200000000 -pkgdir "$dir" -pkgpath "$path" localtest > "$tmp/addpkg" 2>&1; then cat "$tmp/addpkg"; return 1; fi; if ! grep -q 'OK!' "$tmp/addpkg"; then cat "$tmp/addpkg"; return 1; fi; }
core=gno.land/p/g1v9mz7rtgkvwkw90ey6496h5fk6pj6cgyawkvft/dokimi/v1
app=gno.land/r/g1v9mz7rtgkvwkw90ey6496h5fk6pj6cgyawkvft/dokimi/v1
addpkg "$root/integration-sources/dokimi/p" "$core"
addpkg "$root/integration-sources/dokimi/r" "$app"
addpkg "$root/contracts/outcomes" gno.land/r/motivefixture/outcomes
addpkg "$root/contracts/dokimi-outcomes" gno.land/r/motivefixture/dokimioutcomes
query vm/qeval -data "$app.Count()" > "$tmp/count"; grep -q '(0 int)' "$tmp/count"
for mode in fail success; do
 query auth/accounts/"$addr" > "$tmp/account"
 node "$root/scripts/compile-local.mjs" "$addr" "dokimi-$mode" > "$tmp/compiled.json"
 python3 - "$tmp/account" "$tmp/compiled.json" "$tmp/tx.json" <<'PY'
import json,sys
s=open(sys.argv[1]).read();acc=json.loads(s[s.index('{'):])['BaseAccount']
json.dump({'msg':json.load(open(sys.argv[2])),'fee':{'gas_wanted':'35000000','gas_fee':'35000ugnot'},'signatures':None,'memo':''},open(sys.argv[3],'w'),separators=(',',':'));json.dump(acc,open(sys.argv[3]+'.account','w'))
PY
 num=$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["account_number"])' "$tmp/tx.json.account"); seq=$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["sequence"])' "$tmp/tx.json.account")
 printf 'local-only-password\n' | "$key" sign -quiet -home "$tmp/keys" -insecure-password-stdin -tx-path "$tmp/tx.json" -chainid dev -account-number "$num" -account-sequence "$seq" localtest >/dev/null
 "$key" broadcast -remote "127.0.0.1:$port" "$tmp/tx.json" > "$tmp/$mode" 2>&1 || true
 query vm/qeval -data "$app.Count()" > "$tmp/count"; query vm/qeval -data "gno.land/r/gnoland/wugnot.BalanceOf(\"$addr\")" > "$tmp/balance"
 query auth/accounts/"$addr" > "$tmp/account-after"
 python3 - "$tmp/tx.json.account" "$tmp/account-after" "$mode" <<'PYACCOUNT'
import json,sys
before=json.load(open(sys.argv[1])); s=open(sys.argv[2]).read(); after=json.loads(s[s.index('{'):])['BaseAccount']
assert int(after['sequence']) == int(before['sequence'])+1
if sys.argv[3]=='fail': assert int(before['coins'].removesuffix('ugnot'))-int(after['coins'].removesuffix('ugnot'))==35000
PYACCOUNT
 if [[ "$mode" == fail ]]; then grep -q 'wugnot balance mismatch' "$tmp/$mode"; grep -q 'msg:3,success:true' "$tmp/$mode"; grep -q 'msg:4,success:true' "$tmp/$mode"; grep -q '(0 int)' "$tmp/count"; grep -q '(0 int64)' "$tmp/balance"; else
  grep -q 'OK!' "$tmp/$mode"; grep -q '(1 int)' "$tmp/count"; grep -q '(1000 int64)' "$tmp/balance"
  query vm/qeval -data "$app.OwnerOf(1)" > "$tmp/owner"; grep -q "$addr" "$tmp/owner"
  query vm/qeval -data "$app.Matches(1, \"MOTIVE local test\", \"A labelled local-only test\", \"conversion\", \"baseline\", \"candidate\", \"increase\", \"1\", 10)" > "$tmp/matches"; grep -q '(true bool)' "$tmp/matches"
 fi
 if [[ -n "${MOTIVE_EVIDENCE_DIR:-}" ]]; then mkdir -p "$MOTIVE_EVIDENCE_DIR"; cp "$tmp/tx.json" "$MOTIVE_EVIDENCE_DIR/$mode-tx.json"; cp "$tmp/$mode" "$MOTIVE_EVIDENCE_DIR/$mode-result.txt"; cp "$tmp/count" "$MOTIVE_EVIDENCE_DIR/$mode-count.txt"; cp "$tmp/balance" "$MOTIVE_EVIDENCE_DIR/$mode-balance.txt"; cp "$tmp/tx.json.account" "$MOTIVE_EVIDENCE_DIR/$mode-account-before.json"; cp "$tmp/account-after" "$MOTIVE_EVIDENCE_DIR/$mode-account-after.txt"; if [[ "$mode" == success ]]; then cp "$tmp/owner" "$MOTIVE_EVIDENCE_DIR/owner.txt"; cp "$tmp/matches" "$MOTIVE_EVIDENCE_DIR/matches.txt"; fi; fi
 printf '%s: ' "$mode"; grep 'TX HASH:' "$tmp/$mode"; grep -E 'GAS USED:|STORAGE FEE:|TOTAL TX COST:' "$tmp/$mode" || true
done
printf 'PASS: pinned local Dokimi registration and WUGNOT deposit revert and commit together. No public write.\n'
