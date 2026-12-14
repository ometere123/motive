#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
tools_dir="${MOTIVE_TOOLS_DIR:-$root/.tools}"
gno_root="${GNOROOT:-$tools_dir/gno}"
key="$tools_dir/bin/gnokey"; dev="$tools_dir/bin/gnodev"; port=27658
tmp="$(mktemp -d)"
if [[ -n "${MOTIVE_EVIDENCE_DIR:-}" ]]; then mkdir -p "$MOTIVE_EVIDENCE_DIR"; fi
cleanup() { if [[ -n "${node_pid:-}" ]]; then kill "$node_pid" 2>/dev/null || true; wait "$node_pid" 2>/dev/null || true; fi; rm -rf "$tmp"; }
trap cleanup EXIT
if curl -fsS --max-time 1 "http://127.0.0.1:$port/status" >/dev/null 2>&1; then echo 'local port occupied' >&2; exit 1; fi
printf 'local-only-password\nlocal-only-password\n' | "$key" add -home "$tmp/keys" -insecure-password-stdin -nobackup localtest > "$tmp/keylog" 2>&1
addr=$("$key" list -home "$tmp/keys" | sed -n '/localtest/s/.*addr: \(g1[^ ]*\).*/\1/p')
[[ -n "$addr" ]]
(cd "$tmp" && exec "$dev" local -root "$gno_root" -home "$tmp/keys" -no-watch -no-web -node-rpc-listener "127.0.0.1:$port" -paths gno.land/r/gnoland/wugnot > "$tmp/node.log" 2>&1) & node_pid=$!
for i in $(seq 1 300); do if grep -q 'node is ready' "$tmp/node.log" && curl -fsS --max-time 1 "http://127.0.0.1:$port/status" > "$tmp/status" 2>/dev/null; then break; fi; sleep .1; done
python3 - "$tmp/status" <<'PY'
import json,sys
assert json.load(open(sys.argv[1]))['result']['node_info']['network']=='dev'
PY
query() { "$key" query -remote "127.0.0.1:$port" "$@"; }
# Resolve and activate the pinned upstream dependency before adding the candidate guard.
query vm/qeval -data "gno.land/r/gnoland/wugnot.BalanceOf(\"$addr\")" > "$tmp/bootstrap"
grep -q '(0 int64)' "$tmp/bootstrap"
printf 'local-only-password\n' | "$key" maketx addpkg -home "$tmp/keys" -insecure-password-stdin -remote "127.0.0.1:$port" -chainid dev -simulate skip -gas-fee 100000ugnot -gas-wanted 100000000 -pkgdir "$root/contracts/outcomes" -pkgpath gno.land/r/motivefixture/outcomes localtest > "$tmp/deploy" 2>&1
grep -q 'OK!' "$tmp/deploy"
printf 'local-only-password\n' | "$key" maketx addpkg -home "$tmp/keys" -insecure-password-stdin -remote "127.0.0.1:$port" -chainid dev -simulate skip -gas-fee 100000ugnot -gas-wanted 100000000 -pkgdir "$root/contracts/wugnot-intermediary" -pkgpath gno.land/r/motivefixture/wugnotintermediary localtest > "$tmp/deploy-intermediary" 2>&1
grep -q 'OK!' "$tmp/deploy-intermediary"
for mode in expired signer invalid negative attached intermediary native-wrong-exact native-wrong-floor native-ok-exact native-ok-floor allowance-wrong allowance-ok overflow longarg fail success; do
query auth/accounts/"$addr" > "$tmp/account"
if [[ "$mode" == fail || "$mode" == success ]]; then node "$root/scripts/compile-local.mjs" "$addr" "$mode" > "$tmp/compiled.json"; fi
python3 - "$tmp/account" "$addr" "$mode" "$tmp/tx.json" "$tmp/compiled.json" <<'PY'
import json,sys
s=open(sys.argv[1]).read(); account=json.loads(s[s.index('{'):])['BaseAccount']; addr,mode,out,compiled=sys.argv[2:]
def call(path,fn,args,send=''): return {'@type':'/vm.m_call','caller':addr,'send':send,'max_deposit':'','pkg_path':path,'func':fn,'args':args}
guard='gno.land/r/motivefixture/outcomes'; wugnot='gno.land/r/gnoland/wugnot'
other='g14a0y9a64dugh3l7hneshdxr4w0rfkkww9ls35p'
if mode=='expired': msgs=[call(guard,'AssertDeadline',[addr,'1'])]
elif mode=='signer': msgs=[call(guard,'AssertWugnotExact',[other,addr,'0'])]
elif mode=='invalid': msgs=[call(guard,'AssertWugnotExact',[addr,'bad','0'])]
elif mode=='negative': msgs=[call(guard,'AssertWugnotExact',[addr,addr,'-1'])]
elif mode=='attached': msgs=[call(guard,'AssertWugnotExact',[addr,addr,'0'],'1ugnot')]
elif mode=='native-wrong-exact': msgs=[call(guard,'AssertNativeExact',[addr,other,'1'])]
elif mode=='native-wrong-floor': msgs=[call(guard,'AssertNativeAtLeast',[addr,other,'1'])]
elif mode=='native-ok-exact': msgs=[call(guard,'AssertNativeExact',[addr,other,'0'])]
elif mode=='native-ok-floor': msgs=[call(guard,'AssertNativeAtLeast',[addr,other,'0'])]
elif mode=='allowance-wrong': msgs=[call(guard,'AssertWugnotAllowanceExact',[addr,addr,other,'5'])]
elif mode=='allowance-ok': msgs=[call(guard,'AssertWugnotAllowanceExact',[addr,addr,other,'0'])]
elif mode=='overflow': msgs=[call(guard,'AssertNativeExact',[addr,other,'9223372036854775808'])]
elif mode=='longarg': msgs=[call(guard,'AssertNativeExact',[addr,'g1'+'a'*5000,'0'])]
elif mode=='intermediary': msgs=[call('gno.land/r/motivefixture/wugnotintermediary','Attempt',[],'1000ugnot')]
else: msgs=json.load(open(compiled))
tx={'msg':msgs,'fee':{'gas_wanted':'25000000','gas_fee':'25000ugnot'},'signatures':None,'memo':''}
json.dump(tx,open(out,'w'),separators=(',',':'))
json.dump(account,open(out+'.account','w'))
PY
num=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["account_number"])' "$tmp/tx.json.account")
seq=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["sequence"])' "$tmp/tx.json.account")
printf 'local-only-password\n' | "$key" sign -quiet -home "$tmp/keys" -insecure-password-stdin -tx-path "$tmp/tx.json" -chainid dev -account-number "$num" -account-sequence "$seq" localtest >/dev/null
"$key" broadcast -remote "127.0.0.1:$port" "$tmp/tx.json" > "$tmp/$mode" 2>&1 || true
query vm/qeval -data "gno.land/r/gnoland/wugnot.BalanceOf(\"$addr\")" > "$tmp/state"
query auth/accounts/"$addr" > "$tmp/after-account"
python3 - "$tmp/tx.json.account" "$tmp/after-account" "$mode" <<'PYACCOUNT'
import json,sys
before=json.load(open(sys.argv[1])); text=open(sys.argv[2]).read(); after=json.loads(text[text.index('{'):])['BaseAccount']
assert int(after['sequence']) == int(before['sequence'])+1
if sys.argv[3]=='fail':
 assert int(before['coins'].removesuffix('ugnot')) - int(after['coins'].removesuffix('ugnot')) == 25000
PYACCOUNT
if [[ -n "${MOTIVE_EVIDENCE_DIR:-}" ]]; then
 cp "$tmp/tx.json" "$MOTIVE_EVIDENCE_DIR/$mode-tx.json"
 cp "$tmp/$mode" "$MOTIVE_EVIDENCE_DIR/$mode-result.txt"
 cp "$tmp/state" "$MOTIVE_EVIDENCE_DIR/$mode-state.txt"
 cp "$tmp/tx.json.account" "$MOTIVE_EVIDENCE_DIR/$mode-account-before.json"
 cp "$tmp/after-account" "$MOTIVE_EVIDENCE_DIR/$mode-account-after.txt"
fi
if [[ "$mode" == success ]]; then
 # Replay of the exact signed bytes must be rejected by the chain (sequence already used); state must not change.
 "$key" broadcast -remote "127.0.0.1:$port" "$tmp/tx.json" > "$tmp/replay" 2>&1 || true
 grep -qiE 'already exists in cache|sequence|unauthorized' "$tmp/replay"; ! grep -q 'OK!' "$tmp/replay"
 query vm/qeval -data "gno.land/r/gnoland/wugnot.BalanceOf(\"$addr\")" > "$tmp/state"
 printf 'replay: rejected, balance unchanged\n'
fi
case "$mode" in
 expired) grep -q 'deadline expired' "$tmp/$mode"; grep -q '(0 int64)' "$tmp/state";;
 signer) grep -q 'signer mismatch' "$tmp/$mode";;
 invalid) grep -q 'invalid address' "$tmp/$mode";;
 negative) grep -q 'negative amount' "$tmp/$mode";;
 attached) grep -q 'guard accepts no coins' "$tmp/$mode";;
 native-wrong-exact) grep -q 'native balance mismatch' "$tmp/$mode";;
 native-wrong-floor) grep -q 'native balance below minimum' "$tmp/$mode";;
 native-ok-exact|native-ok-floor|allowance-ok) grep -q 'OK!' "$tmp/$mode";;
 allowance-wrong) grep -q 'wugnot allowance mismatch' "$tmp/$mode";;
 overflow) grep -q 'value out of range' "$tmp/$mode"; ! grep -q 'OK!' "$tmp/$mode";;
 longarg) grep -q 'invalid address' "$tmp/$mode";;
 intermediary) grep -q 'invalid non-origin call' "$tmp/$mode"; grep -q '(0 int64)' "$tmp/state";;
 fail) grep -q 'wugnot balance mismatch' "$tmp/$mode"; grep -q 'msg:2,success:true' "$tmp/$mode"; grep -q '(0 int64)' "$tmp/state";;
 success) grep -q 'OK!' "$tmp/$mode"; grep -q '(1000 int64)' "$tmp/state";;
esac
printf '%s: ' "$mode"; grep 'TX HASH:' "$tmp/$mode"
grep -E 'GAS USED:|STORAGE FEE:|TOTAL TX COST:' "$tmp/$mode" || true
done
printf 'PASS: local upstream WUGNOT deposit rollback and success, and expired deadline. Not public-chain execution.\n'
recipient=g14a0y9a64dugh3l7hneshdxr4w0rfkkww9ls35p
for mode in composition-fail composition-success; do
 query auth/accounts/"$addr" > "$tmp/account"
 node "$root/scripts/compile-local.mjs" "$addr" "$mode" > "$tmp/compiled.json"
 python3 - "$tmp/account" "$tmp/compiled.json" "$tmp/tx.json" <<'PY'
import json,sys
s=open(sys.argv[1]).read(); account=json.loads(s[s.index('{'):])['BaseAccount']
tx={'msg':json.load(open(sys.argv[2])),'fee':{'gas_wanted':'40000000','gas_fee':'40000ugnot'},'signatures':None,'memo':''}
json.dump(tx,open(sys.argv[3],'w'),separators=(',',':')); json.dump(account,open(sys.argv[3]+'.account','w'))
PY
 num=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["account_number"])' "$tmp/tx.json.account")
 seq=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["sequence"])' "$tmp/tx.json.account")
 printf 'local-only-password\n' | "$key" sign -quiet -home "$tmp/keys" -insecure-password-stdin -tx-path "$tmp/tx.json" -chainid dev -account-number "$num" -account-sequence "$seq" localtest >/dev/null
 "$key" broadcast -remote "127.0.0.1:$port" "$tmp/tx.json" > "$tmp/$mode" 2>&1 || true
 query vm/qeval -data "gno.land/r/gnoland/wugnot.BalanceOf(\"$addr\")" > "$tmp/state"
 query auth/accounts/"$recipient" > "$tmp/recipient"
 query auth/accounts/"$addr" > "$tmp/after-account"
 if [[ "$mode" == composition-fail ]]; then
   grep -q 'wugnot balance mismatch' "$tmp/$mode"; grep -q 'msg:3,success:true' "$tmp/$mode"; grep -q 'msg:4,success:true' "$tmp/$mode"; grep -q '(1000 int64)' "$tmp/state"; grep -q 'data: null' "$tmp/recipient"
   python3 - "$tmp/tx.json.account" "$tmp/after-account" <<'PY'
import json,sys
before=json.load(open(sys.argv[1])); s=open(sys.argv[2]).read(); after=json.loads(s[s.index('{'):])['BaseAccount']
assert int(after['sequence']) == int(before['sequence'])+1
assert int(before['coins'].removesuffix('ugnot')) - int(after['coins'].removesuffix('ugnot')) == 40000
PY
 else
   grep -q 'OK!' "$tmp/$mode"; grep -q '(2000 int64)' "$tmp/state"; grep -q '"coins": "1ugnot"' "$tmp/recipient"
   python3 - "$tmp/tx.json.account" "$tmp/after-account" <<'PY'
import json,sys
before=json.load(open(sys.argv[1])); s=open(sys.argv[2]).read(); after=json.loads(s[s.index('{'):])['BaseAccount']
assert int(after['sequence']) == int(before['sequence'])+1
assert int(before['coins'].removesuffix('ugnot')) - int(after['coins'].removesuffix('ugnot')) == 41001
PY
 fi
 if [[ -n "${MOTIVE_EVIDENCE_DIR:-}" ]]; then
  cp "$tmp/tx.json" "$MOTIVE_EVIDENCE_DIR/$mode-tx.json"; cp "$tmp/$mode" "$MOTIVE_EVIDENCE_DIR/$mode-result.txt"; cp "$tmp/state" "$MOTIVE_EVIDENCE_DIR/$mode-state.txt"; cp "$tmp/recipient" "$MOTIVE_EVIDENCE_DIR/$mode-recipient.txt"; cp "$tmp/tx.json.account" "$MOTIVE_EVIDENCE_DIR/$mode-account-before.json"; cp "$tmp/after-account" "$MOTIVE_EVIDENCE_DIR/$mode-account-after.txt"
 fi
 printf '%s: ' "$mode"; grep 'TX HASH:' "$tmp/$mode"
 grep -E 'GAS USED:|STORAGE FEE:|TOTAL TX COST:' "$tmp/$mode" || true
done
printf 'PASS: local WUGNOT and native transfer composition rolls back and commits as a single transaction.\n'
