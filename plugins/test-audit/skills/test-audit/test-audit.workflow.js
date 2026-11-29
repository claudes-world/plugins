export const meta = {
  name: 'test-audit',
  description: 'Delete-by-default audit of every test in a repo: planted calibration, evidence, prosecutor/defender/judge per slice, gaps, report',
  phases: [
    { title: 'Setup', detail: 'audit worktree, slices, planted known-bad tests' },
    { title: 'Measure', detail: 'per-test coverage overlap + CI failure history' },
    { title: 'Audit', detail: 'prosecutor -> defender -> judge per slice' },
    { title: 'Gaps', detail: 'critical paths with no real test' },
    { title: 'Report', detail: 'one table, totals, reusable process doc' },
  ],
}

// Args (all required): repo (path to the main checkout), out (evidence dir, outside the repo),
// wt (audit worktree path), base (branch to pin, default origin/dev), slices (optional hint, e.g. "apps/api,apps/web"),
// export (reviewed tree, default <out>-export), sealed (planted id list dir, default <out>-sealed),
// since (cut-off for recent fix-commit tests, any git log --since value, default '3 months ago').
// out, export and sealed must sit outside any git repo. Reviewers see only EX and A; the planted list lives in SEALED.
// Check free disk before launching: a full-suite coverage run filled the host once.
const ARGS = (typeof args !== 'undefined' && args) || {}
for (const k of ['repo', 'out', 'wt']) if (!ARGS[k]) throw new Error(`test-audit: missing arg "${k}"`)
const REPO = ARGS.repo
const A = ARGS.out
const WT = ARGS.wt
const EX = ARGS.export || `${A}-export`
const SEALED = ARGS.sealed || `${A}-sealed`
const BASE = ARGS.base || 'origin/dev'
const SLICE_HINT = ARGS.slices || 'group by top-level product area'
const SINCE = ARGS.since || '3 months ago'
const TOKEN = `Token discipline: never read a full test or CI log; grep/tail -n 40 around an error; command output under 8 KB, rest to files. Do not push anything, do not open PRs, do not touch ${REPO} itself (worktrees only).`
// Second layer behind the git-free export: reviewers are told not to look for history.
const BLIND = `The code under review is ${EX} (read-only, no git). Do not run git history commands (git log, show, diff, blame, reflog) and do not compare it with any other checkout of this repo; judge each test only on its content.`
const BLIND_GREP = 'planted|calibration|canary|seeded|injected|git log|git blame|mtime|timestamp'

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

const SETUP_SCHEMA = { type: 'object', required: ['sha', 'slices', 'planted'], properties: {
  sha: { type: 'string' },
  slices: { type: 'array', items: { type: 'object', required: ['id', 'list', 'files'], properties: {
    id: { type: 'string' }, list: { type: 'string' }, files: { type: 'integer' } } } },
  planted: { type: 'array', items: { type: 'object', required: ['slice', 'file', 'test'], properties: {
    slice: { type: 'string' }, file: { type: 'string' }, test: { type: 'string' }, pattern: { type: 'string' } } } },
} }

phase('Setup')
const setup = await agent(`You prepare a test-quality audit of the repo at ${REPO}. ${TOKEN}
1. mkdir -p ${A}/slices ${A}/evidence ${A}/verdicts. In ${REPO}: git fetch origin; create a detached worktree at ${WT} on ${BASE} (if ${WT} exists from an earlier run, git worktree remove --force ${WT} first). Record the full sha.
2. List every test file in ${WT} (Python test_*.py / *_test.py, TS/JS *.test.* / *.spec.*, plus files under tests/ or e2e/ dirs that are tests; exclude fixtures/data). Split into slices of at most ~60 files each, grouped by directory so related tests share a slice (hint: ${SLICE_HINT}). Slice ids are short kebab names. Write each slice's file list (repo-relative, one per line) to ${A}/slices/<id>.txt.
3. CALIBRATION PLANT: in ${WT}, on a new local branch audit/planted (never pushed), add exactly 3 known-bad tests per slice, in three different existing test files of that slice. Put each in the MIDDLE of the file, between two existing tests, written in the file's own style (naming, helpers, imports, fixtures) so it looks native. Never a new file, never appended at the end of a file, and never the words planted, calibration, canary, audit or fake in a test name, comment or the commit message. Each must be pure theater by the rule "no realistic bug it alone would catch" (e.g. asserting a constant equals its literal value, re-testing an already-tested behaviour through another entry point, asserting a mocked return value comes back). Vary the pattern; they must pass. Commit them with a plain message such as "tests: tidy". Write the list ONLY to ${SEALED}/planted.json (mkdir -p ${SEALED}); never mention it anywhere inside ${A} or ${EX}.
4. EXPORT, in one step after the commit (ctime cannot be set, so never plant into an existing export): ${EX} must not exist yet (if it does from an earlier run: chmod -R u+w ${EX} && rm -rf ${EX}). Then: mkdir -p ${EX} && git -C ${WT} archive audit/planted | tar -x -C ${EX} && find ${EX} -exec touch -h -d '2000-01-01T00:00:00Z' {} + && chmod -R a-w ${EX}. Verify: no .git under ${EX} (find ${EX} -name .git), git -C ${EX} rev-parse fails (not inside any repo), and find ${EX} -printf '%T@\\n' | sort -u prints one value. If any check fails, stop and say so.
Return the sha (${BASE}, before planting), the slices, and the planted list (slice, repo-relative file, test name, pattern).`,
  { label: 'setup', schema: SETUP_SCHEMA, model: 'sonnet' })

const planted = setup.planted
log(`${setup.slices.length} slices, ${setup.slices.reduce((n, s) => n + s.files, 0)} test files, ${planted.length} planted`)

phase('Measure')
const MEASURE_SCHEMA = { type: 'object', required: ['summary'], properties: { summary: { type: 'string' } } }
await agent(`Gather objective evidence for a test audit. Run tests in worktree ${WT}; take any git history only from ${setup.sha}, never from the current branch, and never name the branch or its commits in evidence. Slice file lists are in ${A}/slices/*.txt. ${TOKEN}
For each slice write ${A}/evidence/<slice-id>.md (keep each under ~400 lines) with:
1. Per-test coverage overlap: Python suites -> pytest --cov --cov-context=test (unit tests only; skip postgres-marked/browser ones and say so); TS -> vitest with per-file coverage where practical. Report tests whose covered lines are a subset of other tests' lines ("subsumed by X"), and tests covering under 3 lines of product code.
2. CI history: with gh, look at failed runs of the repo's main CI workflow over the last 60 days; for each failing test name, note whether the failure came from a real bug or from an intentional code change (the same PR updated the test to match). Tests that only ever failed on intentional changes are change detectors.
3. Tests added since ${SINCE} in a "fix:" commit (git log --diff-filter=A --since="${SINCE}" ${setup.sha}).
If an instrument cannot run for a slice, write "unavailable: <reason>" and move on; never block. Use nice -n 10 for test runs. Return one summary line.`,
  { label: 'measure', schema: MEASURE_SCHEMA, model: 'sonnet' })

const VERDICT_SCHEMA = { type: 'object', required: ['reviewed', 'delete', 'merge', 'keep'], properties: {
  reviewed: { type: 'integer' },
  delete: { type: 'array', items: { type: 'string' }, description: 'file::test ids (file::* for a whole file)' },
  merge: { type: 'integer' }, keep: { type: 'integer' },
} }

const prosecute = (s, note) => agent(`You are the PROSECUTOR in a test-quality audit. Slice ${s.id}: files listed in ${A}/slices/${s.id}.txt, in ${EX}. Evidence: ${A}/evidence/${s.id}.md. ${TOKEN}
${BLIND}
${RUBRIC}
Read every test in the slice and the product code it exercises. For each test (or whole file when every test in it shares a verdict) write a verdict DELETE / MERGE(target) / KEEP(bug sentence). Expect to delete a large share; a slice where you keep nearly everything means you applied the rule too softly. Write the table to ${A}/verdicts/${s.id}.prosecutor.md as: | file | test | verdict | one-line reason or bug |.${note || ''}
Return counts and the full DELETE id list.`,
  { label: `prosecute:${s.id}`, phase: 'Audit', schema: VERDICT_SCHEMA })

const defend = (s) => agent(`You are the DEFENDER in a test-quality audit. Slice ${s.id}, code in ${EX}. ${BLIND} The prosecutor's table: ${A}/verdicts/${s.id}.prosecutor.md. ${TOKEN}
For each DELETE or MERGE you disagree with, you may save it ONLY by naming the concrete bug: which line of product code breaks, how it realistically breaks in production, and why no other test, the type checker or review would catch it. Cite the product file:line. No bug sentence, no save. You may also move KEEPs to DELETE if the prosecutor's bug sentence is hypothetical. Write ${A}/verdicts/${s.id}.defender.md: | file | test | appeal | bug + file:line |. Return a one-line count.`,
  { label: `defend:${s.id}`, phase: 'Audit', model: 'sonnet', effort: 'high' })

const judge = (s) => agent(`You are the JUDGE in a test-quality audit. Slice ${s.id}, code in ${EX}. ${BLIND} Read ${A}/verdicts/${s.id}.prosecutor.md and ${A}/verdicts/${s.id}.defender.md and the evidence ${A}/evidence/${s.id}.md. ${TOKEN}
${RUBRIC}
Rule on every contested test with three questions: will this bug actually occur in production; is the test only a defence against our own agents (we trust our system); would the owner want it. Fail any one -> DELETE. Where a defender's bug claim is decisive and cheap to check, verify it with a targeted mutation: make your own writable copy with cp -r ${EX} ${EX}-judge-${s.id} && chmod -R u+w ${EX}-judge-${s.id} (install dependencies there the way the repo's own setup does), break the cited line, run only that test file, confirm the test fails, then rm -rf ${EX}-judge-${s.id}. A test that does not fail on its own bug is DELETE.
Write the final table to ${A}/verdicts/${s.id}.final.md: | file | test | DELETE / MERGE -> target / KEEP | reason |, plus a short MERGE plan (which files collapse into which, so related tests sit together). Return counts and the full final DELETE id list.`,
  { label: `judge:${s.id}`, phase: 'Audit', schema: VERDICT_SCHEMA, effort: 'high' })

const caught = (s, del) => {
  const mine = planted.filter(p => p.slice === s.id)
  const hit = mine.filter(p => del.some(d => d.includes(p.test) || d === `${p.file}::*`))
  return { mine: mine.length, hit: hit.length }
}

const gapsP = agent(`Find GAPS in this repo testing. Code in ${EX}. ${TOKEN}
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

// Blindness check: a verdict that shows awareness of the plant voids that slice's calibration score (never aborts the run).
const BLINDNESS_SCHEMA = { type: 'object', required: ['hits'], properties: { hits: { type: 'array', items: { type: 'object', required: ['slice', 'lines'], properties: {
  slice: { type: 'string' }, lines: { type: 'array', items: { type: 'string' } } } } } } }
const blindness = await agent(`Run exactly: grep -inE '${BLIND_GREP}' ${A}/verdicts/*.md || true
Group the matching lines by slice id (the file name before the first dot). Return one entry per slice with at least one hit, with up to 5 hit lines each (trimmed to 200 chars). No hits -> empty list. Do not read anything else.`,
  { label: 'blindness-check', phase: 'Report', schema: BLINDNESS_SCHEMA, model: 'sonnet' })
for (const r of results.filter(Boolean)) {
  const h = blindness.hits.find(x => x.slice === r.id)
  if (h) { r.calibration = { ...r.calibration, blind: false, scoreExcluded: true, hits: h.lines }; log(`${r.id}: NOT BLIND, calibration score excluded`) }
  else r.calibration = { ...r.calibration, blind: true }
}

phase('Report')
const rows = results.filter(Boolean)
const report = await agent(`Write the test-audit report. Inputs: ${A}/verdicts/*.final.md, ${A}/GAPS.md, ${A}/evidence/*.md. Per-slice numbers: ${JSON.stringify(rows)}. Planted calibration tests (these were added only on the local audit branch and are NOT real tests; exclude them from every count and list): ${JSON.stringify(planted)}. Slices whose calibration has blind: false are NOT BLIND: a reviewer's verdict showed awareness of the plant, so their calibration score is excluded. ${TOKEN}
Write ${A}/REPORT.md in plain declarative English for the owner (no codes, no metaphors): bottom line first (tests reviewed, deleted, merged, kept, lines of test code removed), per-area table, the merge plan (where tests move so related ones sit together), the gaps list, and the calibration result per slice (did the audit catch the planted bad tests; for a NOT BLIND slice write "NOT BLIND, calibration score excluded" instead of a score and quote its hit lines so the owner can clear a false positive).
Also write ${A}/PROCESS.md: the reusable method (delete-by-default rule, theater checklist, evidence instruments, prosecutor/defender/judge, planted calibration tests, gaps lens) written so it can be applied to another repo.
Then make ${A}/delete-list.txt: every final DELETE id across slices, excluding planted ones. Mark a slice as UNCALIBRATED in the report if its calibration hit is below its planted count or it is NOT BLIND (its verdicts are not to be applied until re-audited), and leave its ids out of delete-list.txt. Work only from the files in ${A}. Return a 3-line summary.`,
  { label: 'report', phase: 'Report', model: 'sonnet' })

return { report: `${A}/REPORT.md`, export: EX, process: `${A}/PROCESS.md`, deleteList: `${A}/delete-list.txt`, sha: setup.sha, slices: rows, summary: report }