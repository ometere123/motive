#!/usr/bin/env bash
set -euo pipefail
# User-owned, disposable tools; no keys or writes to a public network.
root="$(cd "$(dirname "$0")/.." && pwd)"
tools_dir="${MOTIVE_TOOLS_DIR:-$root/.tools}"
gno_commit=296f29ac3a70e2110bdc84c0975aa43625b31132
go_sha=00859d7bd6defe8bf84d9db9e57b9a4467b2887c18cd93ae7460e713db774bc1
mkdir -p "$tools_dir"
if [[ ! -x "$tools_dir/go/bin/go" ]]; then
  archive="$(mktemp)"; trap 'rm -f "$archive"' EXIT
  curl --http1.1 --retry 3 --retry-all-errors -fsSL https://go.dev/dl/go1.25.9.linux-amd64.tar.gz -o "$archive"
  printf '%s  %s\n' "$go_sha" "$archive" | sha256sum -c -
  tar -xzf "$archive" -C "$tools_dir"
fi
if [[ ! -d "$tools_dir/gno/.git" ]]; then git clone --depth 1 --branch v1.8.1 https://github.com/gnolang/gno.git "$tools_dir/gno"; fi
git -C "$tools_dir/gno" fetch --depth 1 origin "$gno_commit"
git -C "$tools_dir/gno" checkout --detach "$gno_commit"
export PATH="$tools_dir/go/bin:$PATH" GOBIN="$tools_dir/bin"
mkdir -p "$GOBIN"
(cd "$tools_dir/gno" && go install ./gnovm/cmd/gno ./gno.land/cmd/gnokey ./gno.land/cmd/gnoland)

(cd "$tools_dir/gno/contribs/gnodev" && go install .)
