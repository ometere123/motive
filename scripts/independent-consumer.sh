#!/usr/bin/env bash
# D19: an unrelated project installs the published npm packages from the registry only,
# validates a documented manifest, verifies its digest, and loads a live app from Onyx.
set -euo pipefail
D=$(mktemp -d); cd "$D"; npm init -y >/dev/null
npm install --no-audit --no-fund @motive-gno/schema@0.4.0 @motive-gno/sdk@0.4.0 >/dev/null
cat > consumer.mjs <<'J'
import {validateManifest} from '@motive-gno/schema';
import {manifestDigest,registryPage,loadDeployment} from '@motive-gno/sdk';
const owner='g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er';
const cfg=await (await fetch('https://raw.githubusercontent.com/ometere123/motive/main/deployment/canonical.json')).json();
const dep=loadDeployment(cfg,'onyx-1');const paths=dep.paths;
const own={schemaVersion:1,id:'consumer-app',version:1,name:'Consumer',network:'onyx-1',realm:paths.registry,publisher:owner,components:[{type:'text',text:'hi'}]};
const v=validateManifest(own);if(!v.success)throw Error('manifest rejected');
const d1=await manifestDigest(own),d2=await manifestDigest(JSON.parse(JSON.stringify(own)));
if(d1!==d2||!/^[0-9a-f]{64}$/.test(d1))throw Error('digest unstable');
console.log('PASS schema validation and stable digest',d1.slice(0,16));
if(validateManifest({...own,components:[{type:'iframe'}]}).success)throw Error('iframe accepted');
console.log('PASS hostile component rejected');
const page=await registryPage(0,dep);
if(!page.apps.length)throw Error('no apps loaded');
const a=page.apps[0];console.log('PASS loaded live app from Onyx registry:',a.name??a.id,'total',page.total);
J
node consumer.mjs
