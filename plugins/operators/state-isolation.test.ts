import { expect, test } from 'bun:test'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test.each(['OPERATORS_STATE_DIR', 'WINGMAN_STATE_DIR'])('%s failure stays local to its tools', async blocked => {
  const scratch = mkdtempSync(join(tmpdir(), 'operators-isolation-'))
  try {
    const bad = join(scratch, 'not-a-directory')
    writeFileSync(bad, 'fixture')
    const env = { ...process.env, OPERATORS_TEST_TRANSPORT: 'bun-line',
      OPERATORS_STATE_DIR: join(scratch, 'operators'), WINGMAN_STATE_DIR: join(scratch, 'wingman'), [blocked]: bad }
    const goodTool = blocked === 'OPERATORS_STATE_DIR' ? 'wingman_sessions' : 'operator_sessions'
    const badTool = blocked === 'OPERATORS_STATE_DIR' ? 'operator_sessions' : 'wingman_sessions'
    const messages = [
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'isolation', version: '1' } } },
      { jsonrpc: '2.0', method: 'notifications/initialized', params: {} },
      ...[goodTool, badTool, goodTool].map((name, i) => ({ jsonrpc: '2.0', id: i + 2, method: 'tools/call', params: { name, arguments: {} } })),
    ]
    const child = Bun.spawn(['bun', join(import.meta.dir, 'server.bundle.js')], { env, cwd: scratch,
      stdin: new Blob([messages.map(m => JSON.stringify(m)).join('\n') + '\n']), stdout: 'pipe', stderr: 'pipe' })
    const [out, err, code] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited])
    expect(code, err).toBe(0)
    const replies = out.trim().split('\n').map(line => JSON.parse(line))
    for (const id of [2, 4]) {
      const result = replies.find(r => r.id === id).result
      expect(result.isError).not.toBe(true)
      expect(JSON.parse(result.content[0].text)).toEqual([])
    }
    expect(replies.find(r => r.id === 3).result.isError).toBe(true)
  } finally { rmSync(scratch, { recursive: true, force: true }) }
}, 15000)
