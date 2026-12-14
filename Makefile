.PHONY: doctor test verify-local verify-registry-local verify-wugnot-local verify-dokimi-local verify-txhash e2e build
doctor:
	@node --version
	@./.tools/go/bin/go version
	@./.tools/bin/gno version

test:
	npm run typecheck
	npm test

verify-local:
	./scripts/verify-local.sh

verify-wugnot-local:
	./scripts/verify-wugnot-local.sh

e2e:
	./scripts/e2e.sh

build:
	npm run build

verify-registry-local:
	./scripts/verify-registry-local.sh

verify-dokimi-local:
	./scripts/verify-dokimi-local.sh

verify-txhash:
	./scripts/verify-txinspect.sh

.PHONY: verify-onyx verify-mainnet evidence benchmark
verify-onyx:
	@echo "BLOCKED: fresh Onyx deployment verification is not implemented yet; see deployment/canonical.json"
	@exit 1
verify-mainnet:
	@NODE_USE_ENV_PROXY=1 node scripts/motive.mjs doctor --network gnoland-1
	@echo "BLOCKED: mainnet deployment and expenditure authorization pending"
	@exit 1
evidence:
	@./scripts/verify-txinspect.sh
	@node -e "const fs=require('fs');const ids=fs.readFileSync('PROGRESS.md','utf8').match(/^\| [A-Z][0-9]{2} /gm);if(new Set(ids).size!==91||ids.length!==91)throw Error('Acceptance inventory mismatch'); console.log('91 distinct acceptance IDs')"
benchmark:
	@node scripts/benchmark.mjs
