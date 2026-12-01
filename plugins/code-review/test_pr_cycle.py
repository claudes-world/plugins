"""Exercise PR cycling through a local fake gh; never call GitHub."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

SCRIPT = Path(__file__).parent / 'scripts' / 'gh-pr-cycle'
FAKE = r'''#!/usr/bin/env python3
import json,os,sys
from pathlib import Path
args=sys.argv[1:]
root=Path(os.environ['CYCLE_TEST_ROOT'])
metadata=json.loads((root/'metadata.json').read_text())
with (root/'calls.jsonl').open('a') as log:
    log.write(json.dumps(args)+'\n')
if args[:2]==['pr','view']:
    field=args[args.index('--json')+1]
    value=metadata[field]
    if isinstance(value,dict):value=value['login']
    print(str(value).lower() if isinstance(value,bool) else value)
elif args[:2]==['pr','create']:
    (root/'body.txt').write_text(sys.stdin.read())
    if os.environ.get('CYCLE_TEST_FAIL')=='1':sys.exit(42)
    print('https://example.com/pull/2')
elif args[:2] not in [['pr','close'],['pr','reopen']]:
    sys.exit(90)
'''

class CycleTests(unittest.TestCase):
    def invoke(self, cross=False, draft=False, fail=False):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp)
            fake=root/'gh';fake.write_text(FAKE);fake.chmod(0o755)
            metadata=dict(number=1,title='Review fix',body='First line\nSecond line',
                          baseRefName='feature',headRefName='topic',state='OPEN',
                          isCrossRepository=cross,isDraft=draft,
                          headRepositoryOwner=dict(login='contributor'))
            (root/'metadata.json').write_text(json.dumps(metadata))
            env=dict(os.environ,PATH=str(root)+os.pathsep+os.environ['PATH'],
                     CYCLE_TEST_ROOT=str(root),CYCLE_TEST_FAIL='1' if fail else '0')
            result=subprocess.run([str(SCRIPT),'1'],env=env,capture_output=True,text=True)
            calls=[json.loads(x) for x in (root/'calls.jsonl').read_text().splitlines()]
            body=(root/'body.txt').read_text()
            return result,calls,body

    def test_same_repository_preserves_draft_and_body(self):
        result,calls,body=self.invoke(draft=True)
        self.assertEqual(result.returncode,0,result.stderr)
        create=next(x for x in calls if x[:2]==['pr','create'])
        self.assertEqual(create[create.index('--head')+1],'topic')
        self.assertIn('--draft',create)
        self.assertEqual(body,'First line\nSecond line')
        self.assertNotIn(['pr','reopen','1'],calls)

    def test_fork_qualifies_head_with_owner(self):
        result,calls,_=self.invoke(cross=True)
        self.assertEqual(result.returncode,0,result.stderr)
        create=next(x for x in calls if x[:2]==['pr','create'])
        self.assertEqual(create[create.index('--head')+1],'contributor:topic')
        self.assertNotIn('--draft',create)

    def test_failed_creation_reopens_original(self):
        result,calls,_=self.invoke(cross=True,fail=True)
        self.assertEqual(result.returncode,6,result.stderr)
        self.assertEqual(calls[-1],['pr','reopen','1'])
        self.assertNotIn('Cycled: PR',result.stdout)

if __name__ == '__main__':
    unittest.main()
