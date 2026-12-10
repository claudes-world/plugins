"""Exercise the helper with local Git repositories and a fake package manager."""
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parent / 'scripts/gh-pr-rebase-lockfile'


class LockfileMergeTests(unittest.TestCase):
    def git(self, root, *args):
        return subprocess.check_output(['git', '-C', str(root), *args], stderr=subprocess.STDOUT, text=True).strip()

    def commit(self, root, subject):
        self.git(root, 'add', '-A')
        self.git(root, 'commit', '-qm', subject + '\n\n' + os.environ.get('CODE_REVIEW_TEST_COMMIT_TRAILER', ''))

    def prepare(self, temp, source_conflict=False, lock_conflict=True):
        origin = Path(temp) / 'origin'
        origin.mkdir()
        self.git(origin, 'init', '-q', '-b', 'dev')
        (origin / 'pnpm-lock.yaml').write_text('initial lock\n')
        (origin / 'source.txt').write_text('initial source\n')
        self.commit(origin, 'Initial state')
        work = Path(temp) / 'feature'
        subprocess.run(['git', 'clone', '-q', str(origin), str(work)], check=True)
        self.git(work, 'checkout', '-qb', 'feature')
        if lock_conflict:
            (work / 'pnpm-lock.yaml').write_text('feature lock\n')
        (work / 'source.txt').write_text('feature source\n')
        self.commit(work, 'Feature state')
        (origin / 'pnpm-lock.yaml').write_text('base lock\n')
        if source_conflict:
            (origin / 'source.txt').write_text('base source\n')
        self.commit(origin, 'Base state')
        tools = Path(temp) / 'tools'
        tools.mkdir()
        pnpm = tools / 'pnpm'
        pnpm.write_text('#!/bin/sh\nprintf "base lock\\nfeature dependency\\n" > pnpm-lock.yaml\n')
        pnpm.chmod(0o755)
        env = {**os.environ, 'PATH': str(tools) + os.pathsep + os.environ['PATH']}
        return work, env

    def test_only_lockfile_conflict_resolves_and_preserves_feature_source(self):
        with tempfile.TemporaryDirectory() as temp:
            work, env = self.prepare(temp)
            result = subprocess.run([str(SCRIPT)], cwd=work, env=env, capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
            self.assertEqual((work / 'source.txt').read_text(), 'feature source\n')
            self.assertIn('feature dependency', (work / 'pnpm-lock.yaml').read_text())
            self.assertEqual(len(self.git(work, 'rev-list', '--parents', '-n', '1', 'HEAD').split()), 3)
            self.assertEqual(self.git(work, 'status', '--porcelain'), '')

    def test_source_conflict_stops_without_committing_or_discarding_feature(self):
        with tempfile.TemporaryDirectory() as temp:
            work, env = self.prepare(temp, source_conflict=True)
            before = self.git(work, 'rev-parse', 'HEAD')
            result = subprocess.run([str(SCRIPT)], cwd=work, env=env, capture_output=True, text=True)
            self.assertEqual(result.returncode, 8, result.stdout + result.stderr)
            self.assertEqual(self.git(work, 'rev-parse', 'HEAD'), before)
            self.assertIn('source.txt', self.git(work, 'diff', '--name-only', '--diff-filter=U'))
            self.assertIn('feature source', self.git(work, 'show', ':2:source.txt'))

    def test_similarly_named_staged_file_is_not_included_in_helper_commit(self):
        with tempfile.TemporaryDirectory() as temp:
            work, env = self.prepare(temp)
            before = self.git(work, 'rev-parse', 'HEAD')
            (work / 'pnpm-lock.yaml.notes').write_text('unrelated private notes\n')
            self.git(work, 'add', 'pnpm-lock.yaml.notes')
            result = subprocess.run([str(SCRIPT)], cwd=work, env=env, capture_output=True, text=True)
            self.assertEqual(result.returncode, 6, result.stdout + result.stderr)
            self.assertEqual(self.git(work, 'rev-parse', 'HEAD'), before)
            self.assertIn('pnpm-lock.yaml.notes', self.git(work, 'diff', '--cached', '--name-only'))

    def test_preexisting_merge_is_not_resolved_or_committed(self):
        with tempfile.TemporaryDirectory() as temp:
            work, env = self.prepare(temp)
            self.git(work, 'checkout', '-qb', 'unrelated', 'dev')
            (work / 'pnpm-lock.yaml').write_text('unrelated lock\n')
            self.commit(work, 'Unrelated state')
            unrelated = self.git(work, 'rev-parse', 'HEAD')
            self.git(work, 'checkout', '-q', 'feature')
            merge = subprocess.run(['git', 'merge', '--no-commit', 'unrelated'], cwd=work,
                                   capture_output=True, text=True)
            self.assertNotEqual(merge.returncode, 0)
            before = self.git(work, 'rev-parse', 'HEAD')
            result = subprocess.run([str(SCRIPT)], cwd=work, env=env, capture_output=True, text=True)
            self.assertEqual(result.returncode, 10, result.stdout + result.stderr)
            self.assertEqual(self.git(work, 'rev-parse', 'HEAD'), before)
            self.assertEqual(self.git(work, 'rev-parse', 'MERGE_HEAD'), unrelated)
            self.assertEqual(self.git(work, 'diff', '--name-only', '--diff-filter=U'), 'pnpm-lock.yaml')

    def test_nonconflicting_merge_commits_both_parents(self):
        with tempfile.TemporaryDirectory() as temp:
            work, env = self.prepare(temp, lock_conflict=False)
            result = subprocess.run([str(SCRIPT)], cwd=work, env=env, capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
            self.assertEqual((work / 'source.txt').read_text(), 'feature source\n')
            self.assertEqual(len(self.git(work, 'rev-list', '--parents', '-n', '1', 'HEAD').split()), 3)
            self.assertEqual(self.git(work, 'status', '--porcelain'), '')


if __name__ == '__main__':
    unittest.main()
