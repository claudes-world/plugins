import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import {
  ensureDirs,
  runCli,
  runForeground,
  Runtime,
} from './core.ts'

let root = ''
const childPids = new Set<number>()

function runtime(path: string): Runtime {
  return {
    stateDir: path,
    sessionDir: join(path, 'sessions'),
    logDir: join(path, 'logs'),
    logTailBytes: 20_000,
    logHeadBytes: 4_000,
  }
}

async function waitFor(check: () => boolean, message: string, timeoutMs = 2_000): Promise<void> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (check()) return
    await Bun.sleep(20)
  }
  throw new Error(`timed out waiting for ${message}`)
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'operators-job-logging.'))
})

afterEach(() => {
  for (const pid of childPids) {
    try {
      process.kill(pid, 'SIGKILL')
    } catch {}
  }
  childPids.clear()
  rmSync(root, { recursive: true, force: true })
})

describe('runCli streaming logs', () => {
  test('creates a private log containing output while the child is still running', async () => {
    const path = join(root, 'live.log')
    let finished = false
    const running = runCli(
      [
        process.execPath,
        '-e',
        "process.stdout.write('first byte\\n'); process.stderr.write('stderr byte\\n'); await Bun.sleep(800); process.stdout.write('finished\\n')",
      ],
      root,
      '',
      path,
    ).finally(() => {
      finished = true
    })

    await waitFor(() => existsSync(path) && readFileSync(path, 'utf8').includes('first byte'), 'live output')
    expect(finished).toBe(false)
    expect(statSync(path).mode & 0o777).toBe(0o600)

    const result = await running
    expect(result.combinedText).toContain('first byte')
    expect(result.combinedText).toContain('stderr byte')
    expect(result.combinedText).toContain('finished')
    expect(result.stdoutText).toBe(result.combinedText)
  })

  test('keeps partial output when the child is killed mid-run', async () => {
    const path = join(root, 'killed.log')
    const pidPath = join(root, 'child.pid')
    const running = runCli(
      [
        process.execPath,
        '-e',
        `process.stdout.write('partial before kill\\n'); await Bun.write(${JSON.stringify(pidPath)}, String(process.pid)); await Bun.sleep(30_000)`,
      ],
      root,
      '',
      path,
    )

    await waitFor(() => existsSync(pidPath) && readFileSync(path, 'utf8').includes('partial before kill'), 'child pid and partial output')
    const pid = Number(readFileSync(pidPath, 'utf8'))
    childPids.add(pid)
    process.kill(pid, 'SIGKILL')
    const result = await running
    childPids.delete(pid)

    expect(result.exitCode).not.toBe(0)
    expect(readFileSync(path, 'utf8')).toContain('partial before kill')
    expect(result.combinedText).toContain('partial before kill')
  })

  test('keeps stderr in the log but excludes it from a completed codex journal entry', async () => {
    const rt = runtime(join(root, 'state'))
    ensureDirs(rt)
    const log = join(rt.logDir, 'journal.log')
    const journal = join(root, 'journal.md')
    const fakeCodex = join(root, 'fake-codex.ts')
    const sessionId = '12345678-1234-1234-1234-123456789abc'
    writeFileSync(
      fakeCodex,
      `const outputIndex = process.argv.indexOf('--output-last-message')
if (outputIndex === -1) throw new Error('missing output capture argument')
await Bun.write(process.argv[outputIndex + 1]!, 'clean reply\\n')
process.stderr.write('session id: ${sessionId}\\nstderr warning\\n')
`,
    )
    const { run, final } = await runForeground(
      rt,
      [process.execPath, fakeCodex],
      root,
      '',
      log,
      {
        kind: 'codex_fresh',
        session: 'journal-test',
        cwd: root,
        effort: 'medium',
        sandbox: 'workspace-write',
        network: false,
        model: null,
        journalPath: journal,
        journalMode: 'test',
        journalMessage: 'say hello',
      },
    )

    expect(final.ok).toBe(true)
    expect(run.combinedText).toContain('stderr warning')
    expect(readFileSync(log, 'utf8')).toContain('stderr warning')
    expect(readFileSync(journal, 'utf8')).toContain('**codex:** clean reply')
    expect(readFileSync(journal, 'utf8')).not.toContain('stderr warning')
  })
})
