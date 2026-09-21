"""Acceptance gate for the exact CMO-approved HOY-296 image derivatives."""
import hashlib
import json
from pathlib import Path
import unittest
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
APPROVED = {
    'hero': ('b7e4f979b307eb0cf98986c7bc939c7cab532a5ac5d4f969eb12e3da8a70217e', 'Two closed unmarked volumes facing a blank center.'),
    'og': ('0df3b5731adba221ea016f18555c4775aee315eb04566a6d4e2201b7feaba769', 'A blank slip beside two small abstract geometric tokens.'),
    'no-deal': ('6e01bc8d43cff45c5eecf52f55d0d36353fc8b5544752043bab046ef755ec77c', 'Two lattices stopped at a clear unlit gap.'),
}

class ApprovedAssetsTest(unittest.TestCase):
    def test_asset_gate_is_in_test_all(self):
        scripts = json.loads((ROOT / 'package.json').read_text())['scripts']
        self.assertIn('npm run test:assets', scripts['test:all'].split(' && '))
        self.assertEqual(scripts['test:assets'], 'python3 tests/approved_assets_test.py')

    def test_exact_approved_full_frame_web_derivatives(self):
        manifest_path = ROOT / 'docs/HOY-296-APPROVED-ASSETS.json'
        self.assertTrue(manifest_path.is_file(), 'The approved asset manifest is not prepared yet')
        data = json.loads(manifest_path.read_text())
        self.assertEqual(data['approvalCommentId'], '95b324e9-8e14-4a95-abba-0dba8da34ceb')
        self.assertEqual(data['approvalRevisionId'], 'a1dbc9aa-aa67-4404-960e-a491a018aba7')
        self.assertEqual(set(data['sources']), set(APPROVED))
        self.assertEqual(len(data['derivatives']), 9)
        expected = {(slot, width) for slot in APPROVED for width in [480, 768, 1024]}
        self.assertEqual({(row['slot'], row['width']) for row in data['derivatives']}, expected)
        hashes = set()
        for slot, (digest, alt) in APPROVED.items():
            self.assertEqual(data['sources'][slot]['sha256'], digest)
            self.assertEqual(data['sources'][slot]['alt'], alt)
        for row in data['derivatives']:
            with self.subTest(path=row['path']):
                file = ROOT / row['path']
                self.assertTrue(file.resolve().is_relative_to((ROOT / 'assets/a2a').resolve()))
                payload = file.read_bytes()
                digest = hashlib.sha256(payload).hexdigest()
                self.assertEqual(digest, row['sha256'])
                self.assertEqual(len(payload), row['bytes'])
                self.assertLessEqual(len(payload), 400_000)
                self.assertEqual(row['crop'], [0, 0, 1024, 576])
                with Image.open(file) as image:
                    self.assertEqual(image.format, 'WEBP')
                    self.assertEqual(image.size, (row['width'], row['height']))
                    self.assertEqual(image.width * 9, image.height * 16)
                hashes.add(digest)
        self.assertEqual(len(hashes), 9)
        social = json.loads((ROOT / 'docs/HOY-296-OG-DERIVATIVE.json').read_text())
        self.assertEqual({p.relative_to(ROOT).as_posix() for p in (ROOT / 'assets/a2a').glob('*')}, {r['path'] for r in data['derivatives']} | {social['path']})

    def test_approved_social_jpeg_matches_recorded_derivative(self):
        row = json.loads((ROOT / 'docs/HOY-296-OG-DERIVATIVE.json').read_text())
        self.assertEqual(row['sourceSHA256'], APPROVED['og'][0])
        self.assertEqual(row['approvalCommentId'], '95b324e9-8e14-4a95-abba-0dba8da34ceb')
        self.assertEqual(row['alt'], APPROVED['og'][1])
        self.assertEqual(row['path'], 'assets/a2a/og-social.jpg')
        self.assertEqual(row['crop'], [0, 0, 1024, 576])
        self.assertEqual(row['format'], 'JPEG')
        file = ROOT / row['path']
        self.assertTrue(file.resolve().is_relative_to((ROOT / 'assets/a2a').resolve()))
        payload = file.read_bytes()
        self.assertEqual(hashlib.sha256(payload).hexdigest(), row['sha256'])
        self.assertEqual(len(payload), row['bytes'])
        self.assertLessEqual(len(payload), 400_000)
        with Image.open(file) as image:
            self.assertEqual(image.format, row['format'])
            self.assertEqual(image.size, (row['width'], row['height']))
            self.assertEqual(image.size, (1024, 576))

if __name__ == '__main__':
    unittest.main()
