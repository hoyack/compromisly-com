"""Create full-frame web derivatives from hash-bound, CMO-approved originals.

No generation, retouch, crop, or provider replay. Requires Pillow.
Pass --source-dir containing hero.png, og.png, no-deal.png (outside git).
"""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image, __version__ as pillow_version

ROOT = Path(__file__).resolve().parents[1]
SOURCES = {
    'hero': {
        'candidate': 'compromisly-basalt-cobbles-b',
        'attachmentId': '24e3e325-5222-426b-b453-a3182af86ae0',
        'sha256': 'b7e4f979b307eb0cf98986c7bc939c7cab532a5ac5d4f969eb12e3da8a70217e',
        'alt': 'Two closed unmarked volumes facing a blank center.',
        'usage': 'Hero on / only. Retain both cobbles and the empty slit.',
    },
    'og': {
        'candidate': 'compromisly-thin-card-a',
        'attachmentId': 'c5c14cda-896a-45d9-ad16-c209dca76570',
        'sha256': '0df3b5731adba221ea016f18555c4775aee315eb04566a6d4e2201b7feaba769',
        'alt': 'A blank slip beside two small abstract geometric tokens.',
        'usage': 'OG/social only. Retain card and both detached dashes.',
    },
    'no-deal': {
        'candidate': 'compromisly-settlement-lattice-b',
        'attachmentId': '71c86ce3-54a2-470f-99ad-840a752dd211',
        'sha256': '6e01bc8d43cff45c5eecf52f55d0d36353fc8b5544752043bab046ef755ec77c',
        'alt': 'Two lattices stopped at a clear unlit gap.',
        'usage': 'No-deal explainer only. Not hero, OG, or proof. Retain both lattices and unlit gap on mobile.',
    },
}

def prepare(source_dir):
    source_dir = Path(source_dir).resolve()
    images = {}
    # Verify every source before writing anything.
    for slot, metadata in SOURCES.items():
        source = source_dir / (slot + '.png')
        payload = source.read_bytes()
        if hashlib.sha256(payload).hexdigest() != metadata['sha256']:
            raise ValueError('Unapproved source bytes for ' + slot)
        with Image.open(source) as image:
            if image.format != 'PNG' or image.size != (1024, 576):
                raise ValueError('Unexpected source dimensions or format for ' + slot)
            images[slot] = image.convert('RGB')
    out = ROOT / 'assets/a2a'
    out.mkdir(parents=True, exist_ok=True)
    rows = []
    for slot, image in images.items():
        for width in [480, 768, 1024]:
            height = width * 9 // 16
            target = out / (slot + '-' + str(width) + '.webp')
            image.resize((width, height), Image.Resampling.LANCZOS).save(target, format='WEBP', quality=84, method=6)
            data = target.read_bytes()
            if len(data) > 400_000:
                raise ValueError('Derivative exceeds the approved byte budget')
            rows.append({'slot': slot, 'path': target.relative_to(ROOT).as_posix(), 'width': width, 'height': height,
                         'crop': [0, 0, 1024, 576], 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()})
    manifest = {
        'issue': 'HOY-296', 'approvalIssue': 'HOY-311',
        'approvalCommentId': '95b324e9-8e14-4a95-abba-0dba8da34ceb',
        'approvalRevisionId': 'a1dbc9aa-aa67-4404-960e-a491a018aba7',
        'scope': 'CMO-approved web derivatives prepared, not yet integrated or deployed. All originals and provider jobs remain immutable/non-replayable.',
        'processing': {'pillowVersion': pillow_version, 'format': 'WEBP', 'quality': 84, 'method': 6, 'resampling': 'LANCZOS', 'retouch': False, 'sourceMetadataPublished': False},
        'sources': SOURCES, 'derivatives': rows,
    }
    (ROOT / 'docs/HOY-296-APPROVED-ASSETS.json').write_text(json.dumps(manifest, indent=2) + '\n')
    print(json.dumps({'count': len(rows), 'largestBytes': max(row['bytes'] for row in rows), 'totalBytes': sum(row['bytes'] for row in rows)}))

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-dir', required=True)
    prepare(parser.parse_args().source_dir)
