#!/usr/bin/env bash
set -euo pipefail

# Standalone stdio smoke. This may not run in this sandbox because Bun can
# limit subprocess stdin behavior here. It is intentionally not wired into the
# main harness.

PLUGIN_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STATE="${OPERATORS_SMOKE_STATE:-$(mktemp -d "${TMPDIR:-/tmp}/operators-smoke.XXXXXX")}"
DRIVER="$STATE/smoke-stdio.mjs"

mkdir -p "$STATE"

cat > "$DRIVER" <<'JS'
import { spawn } from 'node:child_process'

const pluginDir = process.env.PLUGIN_DIR
const state = process.env.OPERATORS_STATE_DIR
const proc = spawn('bun', ['server.bundle.js'], {
  cwd: pluginDir,
  env: { ...process.env, OPERATORS_STATE_DIR: state, WINGMAN_STATE_DIR: `${state}-wingman` },
  stdio: ['pipe', 'pipe', 'pipe'],
})

let stdout = ''
let stderr = ''
proc.stdout.on('data', chunk => {
  stdout += chunk.toString('utf8')
})
proc.stderr.on('data', chunk => {
  stderr += chunk.toString('utf8')
})

function send(message) {
  proc.stdin.write(`${JSON.stringify(message)}\n`)
}

send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'operators-stdio-smoke', version: '0.0.1' } } })
send({ jsonrpc: '2.0', method: 'notifications/initialized', params: {} })
send({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} })
send({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'operator_sessions', arguments: {} } })

send({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'wingman_sessions', arguments: {} } })

const deadline = Date.now() + 5000
while (Date.now() < deadline) {
  const responses = stdout.trim().split('\n').filter(Boolean).map(line => JSON.parse(line))
  if (responses.some(r => r.id === 1) && responses.some(r => r.id === 2) && responses.some(r => r.id === 3) && responses.some(r => r.id === 4)) {
    const listed = responses.find(r => r.id === 2).result?.tools ?? []
    for (const name of ['wingman_ask', 'wingman_sessions']) {
      if (!listed.some(t => t.name === name)) throw new Error(`missing tool: ${name}`)
    }
    for (const id of [3, 4]) {
      const reply = responses.find(r => r.id === id)
      if (reply.error || reply.result?.isError || !Array.isArray(JSON.parse(reply.result.content[0].text))) {
        throw new Error(`session listing failed: ${id}`)
      }
    }
    proc.kill()
    console.log('operators stdio smoke: ok')
    process.exit(0)
  }
  await new Promise(resolve => setTimeout(resolve, 50))
}

proc.kill()
throw new Error(`missing stdio responses\nstdout:\n${stdout}\nstderr:\n${stderr}`)
JS

PLUGIN_DIR="$PLUGIN_DIR" OPERATORS_STATE_DIR="$STATE/state" bun "$DRIVER"
