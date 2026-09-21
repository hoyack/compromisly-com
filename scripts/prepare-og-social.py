"""Reproduce the crawler-compatible OG JPEG; approved full frame only."""
import hashlib
import json
import sys
from pathlib import Path
from PIL import Image, __version__

source = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('/home/hoyack/marketing-assets/compromisly/HOY-296/approved-originals/og.png')
expected = '0df3b5731adba221ea016f18555c4775aee315eb04566a6d4e2201b7feaba769'
assert hashlib.sha256(source.read_bytes()).hexdigest() == expected
image = Image.open(source)
assert image.size == (1024, 576)
output = Path('assets/a2a/og-social.jpg')
image.convert('RGB').save(output, format='JPEG', quality=90, optimize=True, progressive=True, subsampling=0)
data = output.read_bytes()
assert len(data) < 400_000
record = {'sourceSHA256': expected, 'approvalCommentId': '95b324e9-8e14-4a95-abba-0dba8da34ceb', 'slot': 'OG/social only', 'crop': [0, 0, 1024, 576], 'path': str(output), 'width': 1024, 'height': 576, 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest(), 'pillow': __version__, 'format': 'JPEG', 'quality': 90, 'progressive': True, 'retouch': False, 'alt': 'A blank slip beside two small abstract geometric tokens.'}
Path('docs/HOY-296-OG-DERIVATIVE.json').write_text(json.dumps(record, indent=2)+'\n')
print(json.dumps(record))
