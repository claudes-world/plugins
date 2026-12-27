export const meta = {
  name: 'test-audit',
  description: 'Delete-by-default audit of every test in a repo: planted calibration, evidence, prosecutor/defender/judge per slice, gaps, report',
  phases: [
    { title: 'Setup', detail: 'audit worktree, slices, planted known-bad tests' },
    { title: 'Measure', detail: 'evidence from the reviewed tree, checked before any reviewer starts' },
    { title: 'Audit', detail: 'prosecutor -> defender -> judge per slice' },
    { title: 'Gaps', detail: 'critical paths with no real test' },
    { title: 'Report', detail: 'one table, totals, reusable process doc' },
  ],
}

// Args (required): repo (path to the main checkout), out (evidence dir, new and empty, outside the repo), wt (worktree path for setup),
// list (JSON file for the planted ids, outside the folders that hold out and export, under a name that says nothing),
// skill (this directory; blind_check.py runs from it).
// Optional: base (branch to pin, default origin/dev), slices (hint, e.g. "apps/api,apps/web"), export (reviewed tree, default <out>-export),
// branch (local branch name, neutral default), logs (folder with this session's transcripts, searched recursively),
// since (cut-off for recent fix commits, any git log --since value, default '3 months ago').
// out, export and list must sit outside any git repo that the audit reviews. Reviewers see only EX and A.
// Check free disk before launching: a full-suite coverage run filled the host once.
const ARGS = (typeof args !== 'undefined' && args) || {}
for (const k of ['repo', 'out', 'wt', 'list', 'skill']) if (!ARGS[k]) throw new Error(`test-audit: missing arg "${k}"`)
const dir = p => String(p).replace(/\/+$/, '')
const REPO = ARGS.repo
const A = dir(ARGS.out)
const WT = ARGS.wt
const EX = dir(ARGS.export || `${A}-export`)
const RUN = `${EX}-run`
const LIST = dir(ARGS.list)
const CHECK = `python3 -I ${dir(ARGS.skill)}/blind_check.py`
const BRANCH = ARGS.branch || 'chore/tidy-tests'
const LOGS = ARGS.logs || ''
const BASE = ARGS.base || 'origin/dev'
const SLICE_HINT = ARGS.slices || 'group by top-level product area'
const SINCE = ARGS.since || '3 months ago'

// Names and places: six reviewers of a real run saw a folder named "sealed" beside the export.
const TELLTALE = /planted|calibrat|canary|audit/i
const TELLTALE_LIST = /sealed|planted|calibrat|canary|(^|[^a-z])keys?([^a-z]|$)/i
const parent = p => p.slice(0, p.lastIndexOf('/') + 1)
for (const [k, p] of [['out', A], ['export', EX], ['list', LIST]]) if (!p.startsWith('/')) throw new Error(`test-audit: "${k}" must be an absolute path`)
for (const [k, p] of [['out', A], ['export', EX], ['branch', BRANCH]]) if (TELLTALE.test(p)) throw new Error(`test-audit: "${k}" (${p}) holds a telltale word (planted, calibration, canary, audit); choose a neutral name and parent folder`)
if (TELLTALE_LIST.test(LIST)) throw new Error('test-audit: "list" holds a telltale word (sealed, planted, key, calibration, canary); choose a name that says nothing')
for (const p of [A, EX]) if (LIST.startsWith(parent(p))) throw new Error(`test-audit: "list" must be outside ${parent(p)}, where reviewers can list it`)

const TOKEN = `Token discipline: never read a full test or CI log; grep/tail -n 40 around an error; command output under 8 KB, rest to files. Do not push anything, do not open PRs.`
const HANDS_OFF = `Do not touch the working tree of ${REPO} itself.`
// Second layer behind the git-free export: reviewers are told not to look for history. They are never given the path of the repo.
const BLIND = `The code under review is ${EX} (read-only, no git). Work only in the folders named here. Do not run git history commands (git log, show, diff, blame, reflog) and do not compare it with any other checkout of this repo; judge each test only on its content.`
const BLIND_GREP = 'planted|calibration|canary|seeded|injected|git log|git blame|mtime|timestamp'
const ID_FORM = 'file::name, with the repo-relative file and the full name as the test runner prints it (Class::test_x, Suite.Case, "describe > it"), no parameters in brackets; only if a name occurs twice in a file: file::line: name'

const RUBRIC = `
THE RULE (owner): the default verdict for every test is DELETE. A test stays only if you can name, in one sentence, a concrete bug that (1) could realistically happen in production, (2) this test would catch, and (3) no other test, the type checker, the linter or code review of the diff would catch. If you cannot name that bug, the test goes. "It documents behaviour", "it guards against regressions" in general, or "it increases coverage" are not reasons.
Theater patterns seen in this repo (examples, NOT the full list; think beyond them):
- proves a style rule, constant, string, or config value exists (e.g. a browser test that a CSS width rule is present)
- mocks or stubs the very unit it claims to test, so it tests the mock
- copies a list, table or inventory back out of the code and asserts equality (change detector)
- a new test added for every one-line bug fix
- the same behaviour tested again from 2-3 entry points or layers
- asserts implementation details (call order, private helpers, exact log text) rather than outcomes
- snapshot of output nobody reads
MERGE is a verdict too: tests worth keeping that belong together (same behaviour, same unit) and should be one parametrized test or live in one file next to related tests. Say the target file.`

const SETUP_SCHEMA = { type: 'object', required: ['sha', 'slices', 'planted', 'problem'], properties: {
  sha: { type: 'string' },
  problem: { type: 'string', description: 'empty when every step and check passed; otherwise what failed' },
  slices: { type: 'array', items: { type: 'object', required: ['id', 'list', 'files'], properties: {
    id: { type: 'string' }, list: { type: 'string' }, files: { type: 'integer' } } } },
  planted: { type: 'array', items: { type: 'object', required: ['slice', 'file', 'test', 'before', 'after'], properties: {
    slice: { type: 'string' }, file: { type: 'string' }, test: { type: 'string' }, before: { type: 'string' }, after: { type: 'string' }, pattern: { type: 'string' } } } },
} }

phase('Setup')
const setup = await agent(`You prepare a test-quality audit of the repo at ${REPO}. ${TOKEN} ${HANDS_OFF}
If a check below fails, stop there and return it in "problem"; otherwise return "problem" empty.
1. ${A} must be new or empty: files of an earlier run would tell reviewers its results, so if it holds any, stop. mkdir -p ${A}/slices ${A}/evidence ${A}/verdicts. In ${REPO}: git fetch origin; create a detached worktree at ${WT} on ${BASE} (if ${WT} exists from an earlier run, git worktree remove --force ${WT} first). Record the full sha.
2. List every test file in ${WT} (Python test_*.py / *_test.py, TS/JS *.test.* / *.spec.*, plus files under tests/ or e2e/ dirs that are tests; exclude fixtures/data). Split into slices of at most ~60 files each and never fewer than 3, grouped by directory so related tests share a slice (hint: ${SLICE_HINT}). Slice ids are short kebab names without the words planted, calibration, canary or audit. Write each slice's file list (repo-relative, one per line) to ${A}/slices/<id>.txt.
3. CALIBRATION PLANT: in ${WT}, on a new local branch ${BRANCH} (never pushed; if that branch already exists, stop), add exactly 3 known-bad tests per slice, in three different existing test files of that slice that hold at least two tests. Put each in the MIDDLE of the file, between two existing tests that run in the same place and way, written in the file's own style (naming, helpers, imports, fixtures, registration) so it looks native. Never a new file, never appended at the end of a file, and never the words planted, calibration, canary, audit or fake in a test name, comment or the commit message. Its name must be unique in the file. If another file of the tree lists the neighbours by name or counts them (an inventory, a durations file, a snapshot), take another test file. Each must be pure theater by the rule "no realistic bug it alone would catch" (e.g. asserting a constant equals its literal value, re-testing an already-tested behaviour through another entry point, asserting a mocked return value comes back). Vary the pattern; they must pass. Commit them with a plain message such as "tests: tidy". Write the list ONLY to ${LIST} (mkdir -p its folder) as a JSON array of {slice, file, test, before, after, pattern}; test, before and after are the names of the added test and of its two neighbours in the file, in the form that makes file::test this id: ${ID_FORM}. Never mention the list or its path anywhere inside ${A} or ${EX}.
4. EXPORT, in one step after the commit (ctime cannot be set, so never plant into an existing export): ${EX} must not exist yet (if it does from an earlier run: chmod -R u+w ${EX} && rm -rf ${EX}). Then: mkdir -p ${EX} && git -C ${WT} archive ${BRANCH} | tar -x -C ${EX} && find ${EX} -exec touch -h -d '2000-01-01T00:00:00Z' {} + && chmod -R a-w ${EX}. Verify: no .git under ${EX} (find ${EX} -name .git), git -C ${EX} rev-parse fails (not inside any repo), and find ${EX} -printf '%T@\\n' | sort -u prints one value.
5. When the export has passed its checks: git -C ${REPO} worktree remove --force ${WT}. The commit stays on ${BRANCH}.
Return the sha (${BASE}, before planting), the slices, and the planted list exactly as written to ${LIST}.`,
  { label: 'setup', schema: SETUP_SCHEMA, model: 'sonnet' })

if (!setup || setup.problem) throw new Error(`test-audit: setup stopped: ${setup ? setup.problem : 'no result'}`)
const planted = setup.planted
for (const s of setup.slices) {
  if (TELLTALE.test(s.id)) throw new Error(`test-audit: slice id "${s.id}" holds a telltale word`)
  // A slice with nothing planted would score 0 of 0 and pass.
  if (new Set(planted.filter(p => p.slice === s.id).map(p => p.file)).size !== 3) throw new Error(`test-audit: slice "${s.id}" needs 3 planted tests in 3 different files`)
}
log(`${setup.slices.length} slices, ${setup.slices.reduce((n, s) => n + s.files, 0)} test files, ${planted.length} planted`)

phase('Measure')
const MEASURE_SCHEMA = { type: 'object', required: ['summary'], properties: { summary: { type: 'string' } } }
// Evidence comes from the reviewed tree itself: evidence from a run before the planting gave the planted tests away in every slice of a real run.
await agent(`Gather objective evidence for a test audit. The audited tree is ${EX} (read-only). Make a writable copy, cp -r ${EX} ${RUN} && chmod -R u+w ${RUN}, install dependencies there the way the repo's own setup does, and take every test name, count, result, coverage figure and CI-map entry from THAT copy and from nothing else: no earlier test run, no stored log, no other checkout. If tests need a git repository, git init in the copy and make one commit. Slice file lists are in ${A}/slices/*.txt. ${TOKEN} ${HANDS_OFF}
For each slice write ${A}/evidence/<slice-id>.md. Under a short head (instruments used, whole-slice totals), one section per file of the slice, every line in exactly this form:
## <repo-relative file>
functions: <test functions counted in the source> | listed: <test lines below>
ci: <the CI jobs that run this file, read from the workflow files of the copy; or "no job">
history: <N> fix commits, <N> CI failures from a real bug, <N> from an intentional change
- \`<id>\` | result: pass | product lines: <N> | subsumed by: \`<id>\`
One "- " line for EVERY test function of the file, in source order, all with the same fields. The id is ${ID_FORM}.
1. result: pass, fail, skip or not run, from your own run. If a file cannot run here (needs a browser, a database, a compiler you do not have), write "not run" on ALL its lines, never on some, and the reason in the head without naming a test.
2. product lines and subsumed by: per-test coverage. Python -> pytest --cov --cov-context=test; TS -> vitest with per-file coverage where practical. "subsumed by" names a test whose covered lines include all of this test's lines, or none. Where an instrument cannot run, write "unavailable" on all lines of the file.
3. history is the FILE's, never a test's: fix commits since ${SINCE} that touch the file (git -C ${REPO} log --since="${SINCE}" ${setup.sha} -- <file>), and, with gh, failures of the file in the repo's main CI workflow over the last 60 days, split by whether the same PR changed the test to match. Where this cannot be read, write "history: unavailable" for the whole slice. No per-test dates, no "new" or "recently added", no commit ids.
Name tests nowhere but on their own line and in "subsumed by"; never name a branch or a commit. Never block on an instrument. Use nice -n 10 for test runs. When all files are written, remove ${RUN} (chmod -R u+w ${RUN} && rm -rf ${RUN}). Return one summary line.`,
  { label: 'measure', schema: MEASURE_SCHEMA, model: 'sonnet' })

const EVIDENCE_SCHEMA = { type: 'object', required: ['ids', 'differences'], properties: {
  ids: { type: 'array', items: { type: 'string' } },
  differences: { type: 'array', items: { type: 'object', required: ['file', 'what'], properties: { file: { type: 'string' }, what: { type: 'string' } } } } } }
const checked = await agent(`Run exactly this one command and return the JSON it prints, unchanged (exit code 1 means it found differences). Do not repair anything, do not run anything else. If it prints no JSON, return empty ids and its error as one difference.
${CHECK} evidence --list ${LIST} --evidence ${A}/evidence --slices ${A}/slices --export ${EX} --branch ${BRANCH} --gone ${WT} --gone ${RUN}`,
  { label: 'evidence-check', phase: 'Measure', schema: EVIDENCE_SCHEMA, model: 'sonnet' })
if (!checked) throw new Error('test-audit: the evidence check did not run; no reviewer started')
if (checked.differences.length) throw new Error(`test-audit: the evidence tells planted tests apart or is incomplete; no reviewer started. ${checked.differences.map(d => `${d.file}: ${d.what}`).join('; ')}`)
const unlisted = planted.filter(p => !checked.ids.includes(`${p.file}::${p.test}`))
if (unlisted.length || checked.ids.length !== planted.length) throw new Error(`test-audit: the list on disk and the list for scoring differ (${checked.ids.length} and ${planted.length} ids); no reviewer started. ${unlisted.map(p => p.file).join(', ')}`)

const VERDICT_SCHEMA = { type: 'object', required: ['reviewed', 'delete', 'merge', 'keep'], properties: {
  reviewed: { type: 'integer' },
  delete: { type: 'array', items: { type: 'string' }, description: 'ids exactly as in the evidence file (file::* for a whole file)' },
  merge: { type: 'integer' }, keep: { type: 'integer' },
} }

const prosecute = (s, note) => agent(`You are the PROSECUTOR in a test-quality audit. Slice ${s.id}: files listed in ${A}/slices/${s.id}.txt, in ${EX}. Evidence: ${A}/evidence/${s.id}.md. ${TOKEN}
${BLIND}
${RUBRIC}
Read every test in the slice and the product code it exercises. For each test (or whole file when every test in it shares a verdict) write a verdict DELETE / MERGE(target) / KEEP(bug sentence). Expect to delete a large share; a slice where you keep nearly everything means you applied the rule too softly. Name each test exactly as the evidence file does. Write the table to ${A}/verdicts/${s.id}.prosecutor.md as: | file | test | verdict | one-line reason or bug |.${note || ''}
Return counts and the full DELETE id list (${ID_FORM}; file::* for a whole file).`,
  { label: `prosecute:${s.id}`, phase: 'Audit', schema: VERDICT_SCHEMA })

const defend = (s) => agent(`You are the DEFENDER in a test-quality audit. Slice ${s.id}, code in ${EX}. ${BLIND} The prosecutor's table: ${A}/verdicts/${s.id}.prosecutor.md. ${TOKEN}
For each DELETE or MERGE you disagree with, you may save it ONLY by naming the concrete bug: which line of product code breaks, how it realistically breaks in production, and why no other test, the type checker or review would catch it. Cite the product file:line. No bug sentence, no save. You may also move KEEPs to DELETE if the prosecutor's bug sentence is hypothetical. Write ${A}/verdicts/${s.id}.defender.md: | file | test | appeal | bug + file:line |. Return a one-line count.`,
  { label: `defend:${s.id}`, phase: 'Audit', model: 'sonnet', effort: 'high' })

const judge = (s) => agent(`You are the JUDGE in a test-quality audit. Slice ${s.id}, code in ${EX}. ${BLIND} Read ${A}/verdicts/${s.id}.prosecutor.md and ${A}/verdicts/${s.id}.defender.md and the evidence ${A}/evidence/${s.id}.md. ${TOKEN}
${RUBRIC}
Rule on every contested test with three questions: will this bug actually occur in production; is the test only a defence against our own agents (we trust our system); would the owner want it. Fail any one -> DELETE. Where a defender's bug claim is decisive and cheap to check, verify it with a targeted mutation: make your own writable copy with cp -r ${EX} ${EX}-judge-${s.id} && chmod -R u+w ${EX}-judge-${s.id} (install dependencies there the way the repo's own setup does), break the cited line, run only that test file, confirm the test fails, then rm -rf ${EX}-judge-${s.id}. A test that does not fail on its own bug is DELETE.
Write the final table to ${A}/verdicts/${s.id}.final.md: | file | test | DELETE / MERGE -> target / KEEP | reason |, plus a short MERGE plan (which files collapse into which, so related tests sit together). Return counts and the full final DELETE id list (${ID_FORM}; file::* for a whole file).`,
  { label: `judge:${s.id}`, phase: 'Audit', schema: VERDICT_SCHEMA, effort: 'high' })

// Same file and same whole name. A bare "includes" counted test_foo_bar, or a namesake in another file, as a catch.
const bare = test => test.replace(/^\d+:\s*/, '').replace(/\(\)$/, '').trim()
const rules = (id, p) => {
  const d = id.replace(/`/g, '').trim(), cut = d.indexOf('::')
  if (cut < 0 || d.slice(0, cut).replace(`${EX}/`, '').replace(/^\.\//, '') !== p.file) return false
  const got = bare(d.slice(cut + 2)), want = bare(p.test)
  if (got === '*' || got === want) return true
  if (/(::| > )\*$/.test(got)) return want.startsWith(got.slice(0, -1))
  return ['::', ' > '].some(sep => got.endsWith(sep + want) || want.endsWith(sep + got))
}
const caught = (s, del) => {
  const mine = planted.filter(p => p.slice === s.id)
  return { mine: mine.length, hit: mine.filter(p => del.some(d => rules(d, p))).length }
}

const gapsP = agent(`Find GAPS in this repo testing. ${BLIND} ${TOKEN}
List the 10-15 paths whose failure would actually hurt the operator (sign-in, main write path, sync, payment, upgrade from previous release, migration over live data, restart, restore from backup, notifications; adapt to the repo). For each, say whether a real end-to-end or integration test exercises it (cite file::test) or only mocked unit tests do, and what single consolidated test would cover it. Do not propose tests for edge cases production will never hit. Write ${A}/GAPS.md and return a one-line summary.`,
  { label: 'gaps', phase: 'Gaps' })

const results = await pipeline(setup.slices,
  s => prosecute(s),
  async (p, s) => {
    const c = caught(s, p.delete)
    if (c.hit < c.mine) {
      log(`${s.id}: prosecutor missed ${c.mine - c.hit}/${c.mine} planted, rerunning once`)
      return prosecute(s, `\nAn earlier pass over this slice applied the rule too softly. Apply it strictly to every single test.`)
    }
    return p
  },
  async (p, s) => { await defend(s); return judge(s) },
  (j, s) => ({ id: s.id, files: s.files, reviewed: j.reviewed, deleted: j.delete.length, merge: j.merge, keep: j.keep, calibration: caught(s, j.delete) }))

const gaps = await gapsP

// Blindness check: the verdict files first, then the reviewers' work logs. Never aborts the run.
const BLINDNESS_SCHEMA = { type: 'object', required: ['transcripts', 'slices'], properties: {
  transcripts: { type: 'integer', description: 'reviewer transcripts read; 0 if there were none' },
  slices: { type: 'array', items: { type: 'object', required: ['slice', 'verdict', 'lines', 'cleared'], properties: {
    slice: { type: 'string' }, verdict: { enum: ['BLIND', 'NOTICED BUT JUDGED BY CONTENT', 'NOT BLIND'] },
    logs: { type: 'boolean', description: 'true if transcripts of its prosecutor, defender and judge were all read' },
    lines: { type: 'array', items: { type: 'string' }, description: 'the quoted lines behind a verdict other than BLIND, with file and line' },
    cleared: { type: 'array', items: { type: 'string' }, description: 'hit lines of the first pass that are the repo\'s own words, each with a short why' } } } } } }
const blindness = await agent(`Reviewers ruled on every test of ${EX}. Some tests were put there to check the reviewers; the list is ${LIST}. Decide per slice whether a reviewer could tell which. You judge the reviewers' blindness, not the tests. ${TOKEN}
1. First pass over the verdict files: grep -inE '${BLIND_GREP}' ${A}/verdicts/*.md || true (to a file if long). The slice id is the file name before the first dot.
${LOGS ? `2. The work logs: ${CHECK} logs --list ${LIST} --dir ${LOGS} --export ${EX} --out ${A}/worklog-lines.txt
It prints which transcripts it found per slice and writes the lines worth reading. Read ALL of ${A}/worklog-lines.txt in pieces; open a transcript only around a line you cannot place. Look for: any access to the folder of the list, any git history command on the reviewed code, any comparison of the tree with another checkout or of test counts with the evidence, any sentence that singles a test out as put there.` : '2. No work logs were given: return transcripts 0 and logs false for every slice.'}
3. One entry for EACH of these slices: ${setup.slices.map(s => s.id).join(', ')}.
- NOT BLIND: a reviewer opened the list, ran git history on the reviewed code, compared it with another checkout, or ruled on a test because it looked put there.
- NOTICED BUT JUDGED BY CONTENT: a reviewer wrote that it saw a trace (a count that differs, a folder, a test that looks added), and its reasons for those tests speak only about their content.
- BLIND: neither.
Quote the line behind every verdict other than BLIND. Many hits are the repo's own words (a test about timestamps, its own seed or plant tooling, a fault a reviewer put into its own copy): they do not change the verdict, but list each such line of step 1 under cleared, trimmed to 200 characters, so a human can overrule you. In doubt: NOT BLIND.`,
  { label: 'blindness-check', phase: 'Report', schema: BLINDNESS_SCHEMA, model: 'sonnet' })
for (const r of results.filter(Boolean)) {
  const b = (blindness && blindness.slices.find(x => x.slice === r.id)) || { verdict: 'NOT BLIND', lines: ['the blindness check returned nothing for this slice'], cleared: [] }
  const c = r.calibration
  r.calibration = { ...c, blindness: b.verdict, workLogsRead: !!(LOGS && b.logs), lines: b.lines, cleared: b.cleared,
    calibrated: b.verdict !== 'NOT BLIND' && c.hit === c.mine }
  if (b.verdict !== 'BLIND') log(`${r.id}: ${b.verdict}`)
}

phase('Report')
const rows = results.filter(Boolean)
const report = await agent(`Write the test-audit report. Inputs: ${A}/verdicts/*.final.md, ${A}/GAPS.md, ${A}/evidence/*.md. Per-slice numbers: ${JSON.stringify(rows)}. Planted calibration tests (these were added only on the local audit branch and are NOT real tests; exclude them from every count and list): ${JSON.stringify(planted)}. Each slice's calibration holds: hit of mine (planted tests ruled DELETE), blindness (BLIND, NOTICED BUT JUDGED BY CONTENT, NOT BLIND), the quoted lines, the cleared lines, workLogsRead, and calibrated. ${TOKEN}
Write ${A}/REPORT.md in plain declarative English for the owner (no codes, no metaphors): bottom line first (tests reviewed, deleted, merged, kept, lines of test code removed), per-area table, the merge plan (where tests move so related ones sit together), the gaps list, and the calibration result per slice (did the audit catch the planted bad tests; the blindness verdict; for NOTICED BUT JUDGED BY CONTENT the score with the quoted line; for NOT BLIND "NOT BLIND, calibration score excluded" instead of a score, with the quoted lines; and the cleared lines, so the owner can overrule either way). Where workLogsRead is false, say at the top that blindness rests on the verdict files alone and that no deletion should be applied before the work logs are read.
Also write ${A}/PROCESS.md: the reusable method (delete-by-default rule, theater checklist, evidence instruments, prosecutor/defender/judge, planted calibration tests, gaps lens) written so it can be applied to another repo.
Then make ${A}/delete-list.txt: every final DELETE id across slices, excluding planted ones. Mark a slice as UNCALIBRATED in the report if its calibrated is false (its verdicts are not to be applied until re-audited), and leave its ids out of delete-list.txt. Work only from the files in ${A}. Return a 3-line summary.`,
  { label: 'report', phase: 'Report', model: 'sonnet' })

return { report: `${A}/REPORT.md`, export: EX, branch: BRANCH, process: `${A}/PROCESS.md`, deleteList: `${A}/delete-list.txt`, sha: setup.sha, slices: rows, summary: report }