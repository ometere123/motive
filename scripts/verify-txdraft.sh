#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
key="$root/.tools/bin/gnokey"
PATH="$root/.tools/go/bin:$PATH" go -C "$root/tools/txinspect" build -o "$tmp/txdraft" ./cmd/txdraft
# This throwaway key is only used to compare two offline encoders; no network is contacted.
printf 'local-only-password\nlocal-only-password\n' | "$key" add -home "$tmp/keys" -insecure-password-stdin -nobackup localtest > "$tmp/keylog" 2>&1
addr=$("$key" list -home "$tmp/keys" | sed -n '/localtest/s/.*addr: \(g1[^ ]*\).*/\1/p')
[[ -n "$addr" ]]
mkdir "$tmp/pkg"
printf 'module = "gno.land/r/%s/example/v1"\ngno = "0.9"\n' "$addr" > "$tmp/pkg/gnomod.toml"
printf 'package example\n\nfunc Value() int { return 1 }\n' > "$tmp/pkg/example.gno"
path="gno.land/r/$addr/example/v1"
"$tmp/txdraft" -owner "$addr" -pkgpath "$path" -pkgdir "$tmp/pkg" -gas-wanted 100000000 -gas-fee 100000ugnot -max-deposit 5000000ugnot > "$tmp/draft.json"
"$key" maketx addpkg -home "$tmp/keys" -broadcast=false -pkgpath "$path" -pkgdir "$tmp/pkg" -gas-wanted 100000000 -gas-fee 100000ugnot -max-deposit 5000000ugnot localtest > "$tmp/official.json"
python3 - "$tmp/draft.json" "$tmp/official.json" <<'PY'
import json,sys
with open(sys.argv[1]) as a, open(sys.argv[2]) as b:
    assert json.load(a)==json.load(b), 'draft differs from gnokey maketx addpkg'
PY
if "$tmp/txdraft" -owner "$addr" -pkgpath gno.land/r/other/example -pkgdir "$tmp/pkg" -gas-wanted 1 -gas-fee 1ugnot -max-deposit 1ugnot > /dev/null 2>&1; then echo 'foreign namespace accepted' >&2; exit 1; fi
if "$tmp/txdraft" -owner "$addr" -pkgpath "$path" -pkgdir "$tmp/pkg" -gas-wanted 1 -gas-fee 1ugnot -max-deposit 0ugnot > /dev/null 2>&1; then echo 'zero deposit accepted' >&2; exit 1; fi
printf 'PASS: offline add-package draft matches pinned gnokey; foreign namespace and zero deposit rejected. No network or public key used.\n'
