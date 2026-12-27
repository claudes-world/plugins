"""Exercise latest-codex-model through a local fake codex; never call Codex."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parent / 'scripts/latest-codex-model'


def model(slug, visibility='list'):
    return {'slug': slug, 'visibility': visibility}


class LatestCodexModelTests(unittest.TestCase):
    def invoke(self, family, output, code=0):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / 'models.json').write_text(output)
            fake = root / 'codex'
            fake.write_text(f'#!/bin/sh\n[ "$*" = "debug models" ] || exit 90\ncat "{root}/models.json"\nexit {code}\n')
            fake.chmod(0o755)
            env = dict(os.environ, PATH=str(root) + os.pathsep + os.environ['PATH'])
            return subprocess.run([str(SCRIPT), family], env=env, capture_output=True, text=True)

    def test_versions_compare_as_numbers_within_one_family(self):
        catalog = json.dumps({'models': [model(s) for s in (
            'gpt-6.9-sol', 'gpt-6.10-sol', 'gpt-6-sol', 'gpt-6.11-astra', 'gpt-7-luna', 'gpt-7-sol-mini')]})
        self.assertEqual(self.invoke('sol', catalog).stdout, 'gpt-6.10-sol\n')
        self.assertEqual(self.invoke('astra', catalog).stdout, 'gpt-6.11-astra\n')

    def test_hidden_models_are_skipped(self):
        catalog = json.dumps({'models': [model('gpt-6.2-sol'), model('gpt-6.3-sol', 'hide')]})
        self.assertEqual(self.invoke('sol', catalog).stdout, 'gpt-6.2-sol\n')

    def test_unreadable_list_prints_no_name(self):
        for output, code in (('', 1), ('not json', 0), ('[]', 0), ('{"models": []}', 0)):
            with self.subTest(output=output, code=code):
                result = self.invoke('sol', output, code)
                self.assertEqual((result.stdout, result.returncode), ('', 1))
                self.assertIn('without -m', result.stderr)


if __name__ == '__main__':
    unittest.main()
