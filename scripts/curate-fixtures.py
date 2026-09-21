#!/usr/bin/env python3
"""Import only the public synthetic fixture subset, never working documents or private keys."""
import hashlib
import json
import pathlib
import sys

source = pathlib.Path(sys.argv[1])
bundle_bytes = (source / 'cmp.protocol.v0.1.publishable-examples.v2.json').read_bytes()
assert hashlib.sha256(bundle_bytes).hexdigest() == '5ac39b656c872cfb18133e011197dd02c8146f00d7ae5c5448774433fc307957'
bundle = json.loads(bundle_bytes)
target = pathlib.Path('fixtures/publishable-v2')

def retain(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists():
        assert path.read_bytes() == data, f'Refusing to rewrite {path}'
    else:
        path.write_bytes(data)

for path in sorted((source / 'examples').glob('receipt-*.json')):
    retain(target / 'examples' / path.name, path.read_bytes())
retain(target / 'keys/preview-demo.json', (source / 'keys/preview-demo.json').read_bytes())
subset = {key: bundle[key] for key in ('protocol', 'kDoubleAuction', 'reasonCodes')}
retain(target / 'build-input.json', (json.dumps(subset, indent=2, ensure_ascii=False) + '\n').encode())
# Historical examples are negative/test-only data, never copied into the public site.
historical = pathlib.Path(sys.argv[2]).read_bytes()
assert hashlib.sha256(historical).hexdigest() == 'a1d10e74ecc94aa41c94141c7428c42a5de43a8068bd074711801d5f1d677e96'
retain(pathlib.Path('tests/fixtures/historical-worked-examples.json'), historical)
print('Curated eight signed receipt files, public key, build input, and historical test-only data.')
