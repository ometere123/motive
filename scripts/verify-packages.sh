#!/usr/bin/env bash
# Builds, packs and tests the public npm packages in a clean directory outside the repository.
# Usage: scripts/verify-packages.sh            -> test locally packed tarballs
#        MOTIVE_FROM_REGISTRY=0.1.0 scripts/verify-packages.sh -> test the versions published to npm
# No token is read or required. Runs anywhere Node >= 20 and npm are installed.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
export npm_config_cache="$tmp/cache" npm_config_fund=false npm_config_audit=false npm_config_update_notifier=false
pkgs=(schema sdk cli create-app)
spec=()
if [[ -n "${MOTIVE_FROM_REGISTRY:-}" ]]; then
  for p in "${pkgs[@]}"; do spec+=("@motive-gno/$p@$MOTIVE_FROM_REGISTRY"); done
else
  (cd "$root" && npm run build:packages >/dev/null)
  mkdir -p "$tmp/tarballs"
  for p in "${pkgs[@]}"; do (cd "$root/packages/$p" && npm pack --silent --pack-destination "$tmp/tarballs" >/dev/null); done
  for t in "$tmp"/tarballs/*.tgz; do spec+=("$t"); done
  # Tarball hygiene: only dist, README, LICENSE, package.json; no sources, tests, env files or secrets.
  for t in "$tmp"/tarballs/*.tgz; do
    bad="$(tar -tzf "$t" | grep -Ev '^package/(dist/|README.md$|LICENSE$|package.json$)' || true)"
    [[ -z "$bad" ]] || { echo "Unexpected files in $t:"; echo "$bad"; exit 1; }
    if tar -xzOf "$t" | grep -aEq 'npm_[A-Za-z0-9]{30,}|BEGIN [A-Z ]*PRIVATE KEY'; then echo "secret-like content in $t"; exit 1; fi
    if [[ -n "${NPM_TOKEN:-}" ]] && tar -xzOf "$t" | grep -aqF -- "$NPM_TOKEN"; then echo "token present in $t"; exit 1; fi
  done
fi
work="$tmp/consumer"; mkdir -p "$work"; cd "$work"
npm init -y >/dev/null
npm install "${spec[@]}" typescript@5.9.3 @types/node@24.10.1 >/dev/null
fx=g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5; other=g107eem5jpqrklstpwgdhn5mh0acp67zd49h3vfx

echo '--- SDK: ESM import, plan, verify, deployment gate'
cat > sdk.mjs <<JS
import assert from 'node:assert/strict';
import {composePlan, verifyAgainstPlan, loadDeployment, validateManifest, isGnoAddress} from '@motive-gno/sdk';
import {isGnoAddress as same} from '@motive-gno/schema';
assert.equal(isGnoAddress, same);               // one shared schema copy
const plan = await composePlan({network:'onyx-1',signer:'$fx',guard:'gno.land/r/$fx/motive/outcomes/v1',before:[],
  actions:[{'@type':'/bank.MsgSend',to_address:'$other',amount:'17ugnot'}],after:[{func:'AssertNativeExact',args:['$fx','$other','117']}],
  fee:{gasWanted:'50000000',gasFeeUgnot:'100000'}});
assert.match(plan.digest,/^[a-f0-9]{64}\$/);
const ok = await verifyAgainstPlan(plan,{...plan.tx,signatures:[]},{network:'onyx-1',height:'1',nodeReportedResult:'success'});
assert.equal(ok.verdict,'confirmed');
const bad = await verifyAgainstPlan(plan,{...plan.tx,memo:'x',signatures:[]},{network:'onyx-1',height:'1',nodeReportedResult:'success'});
assert.equal(bad.verdict,'mismatch');
assert.throws(()=>loadDeployment({schemaVersion:1,status:'AWAITING_RECOVERABLE_SIGNER',network:'onyx-1',canonicalAddress:null},'onyx-1'));
assert.equal(validateManifest({}).success,false);
console.log('sdk ok', plan.digest.slice(0,12));
JS
node sdk.mjs

echo '--- CLI: installed binary'
cat > plan-input.json <<JSON
{"network":"onyx-1","signer":"$fx","guard":"gno.land/r/$fx/motive/outcomes/v1","before":[],
 "actions":[{"@type":"/bank.MsgSend","to_address":"$other","amount":"17ugnot"}],
 "after":[{"func":"AssertNativeExact","args":["$fx","$other","117"]}],"fee":{"gasWanted":"50000000","gasFeeUgnot":"100000"}}
JSON
npx --no-install motive plan --file plan-input.json --out plan.json 2>/dev/null
node -e "const p=require('./plan.json');require('fs').writeFileSync('tx.json',JSON.stringify({...p.tx,signatures:[]}));require('fs').writeFileSync('obs.json',JSON.stringify({network:'onyx-1',height:'1',nodeReportedResult:'success'}))"
npx --no-install motive verify --plan plan.json --decoded tx.json --observation obs.json | grep -q '"confirmed"'
if npx --no-install motive plan --file plan-input.json --out plan.json 2>/dev/null; then echo 'CLI overwrote an output file'; exit 1; fi
if npx --no-install motive deployment --file plan-input.json --network onyx-1 2>/dev/null; then echo 'deployment gate opened'; exit 1; fi
echo 'cli ok'

echo '--- create-app: scaffold, install, check'
npx --no-install create-app app --id clean-room --publisher "$fx" --realm gno.land/r/gnoland/wugnot >/dev/null
(cd app && npm install "${spec[@]}" >/dev/null && npm run --silent validate && npm run --silent check | grep -q '^sha256: [a-f0-9]\{64\}$')
echo 'create-app ok'

echo '--- TypeScript declarations (strict, NodeNext)'
cat > types.ts <<TS
import {composePlan, type ProtectedPlan, type Verification, loadDeployment, type Deployment} from '@motive-gno/sdk';
import {manifestSchema, type Manifest} from '@motive-gno/schema';
import {run} from '@motive-gno/cli';
import {scaffold} from '@motive-gno/create-app';
const p: Promise<ProtectedPlan> = composePlan({});
const d: (c: unknown) => Deployment = c => loadDeployment(c, 'onyx-1');
const v: Verification['verdict'] = 'confirmed';
const m: Manifest | undefined = undefined;
void [p, d, v, m, manifestSchema, run, scaffold];
TS
npx --no-install tsc --noEmit --strict --module nodenext --moduleResolution nodenext --target es2022 --skipLibCheck false types.ts
echo 'types ok'
echo 'PASS: packages verified in a clean directory'
