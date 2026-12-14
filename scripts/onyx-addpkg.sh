#!/usr/bin/env bash
# Builds an unsigned addpkg tx for a bundle package and sends it through the policy-gated pipeline.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"; O=$(python3 -c "import json;print(json.load(open('$root/deployment/canonical.json'))['canonicalAddress'])")
name="$1"; sub="$2"; w="$(mktemp -d)"
"$root/.tools/bin/gnokey" maketx addpkg -home "${MOTIVE_KEY_HOME:-$HOME/.motive/keys}" -broadcast=false -gas-fee 2000000ugnot -gas-wanted 100000000 -max-deposit "${DEPOSIT:-6000000ugnot}" -pkgdir "$root/release-artifacts/$O/$name" -pkgpath "gno.land/r/$O/motive/$sub/v1" motive-onyx > "$w/tx.json"
node "$root/scripts/onyx-tx.mjs" "$w/tx.json" "deploy-$sub"
