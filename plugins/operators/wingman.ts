import { dirname, join, resolve } from 'path'
import { fileURLToPath } from 'url'
import {
  asObject,
  clearSessionReservation,
  codexFreshArgv,
  codexResumeArgv,
  content,
  expandHome,
  headFile,
  JsonObject,
  listSessions,
  loadSession,
  logPath,
  maybeLoadSession,
  optionalBoolean,
  optionalString,
  parseEffort,
  parseBoolean,
  parseSandbox,
  reserveSessionName,
  Runtime,
  runtimeFromConfig,
  requiredString,
  runForeground,
  tailFile,
  toolText,
} from './core.ts'

const PLUGIN_DIR = dirname(fileURLToPath(import.meta.url))
const CODEX_BIN = process.env.WINGMAN_CODEX_BIN ?? process.env.OPERATORS_CODEX_BIN ?? 'codex'
const RT: Runtime = runtimeFromConfig({
  configPath: process.env.WINGMAN_CONFIG_PATH ?? join(PLUGIN_DIR, 'wingman-config.json'),
  stateEnv: 'WINGMAN_STATE_DIR',
  defaultStateDir: '~/.local/state/wingman',
})

const WINGMAN_MODES: Record<string, string> = {
  'open-question': 'Treat this as an open research question. Explore the tradeoffs and answer directly.',
  'plan-first-critique': 'First restate a concise plan, then critique that plan before giving your recommendation.',
  'ask-first': 'Ask clarifying questions first if the request is under-specified. Otherwise answer directly.',
  'stress-test-my-conclusion': 'Stress-test my conclusion. Try to break it, then say what still survives.',
  synthesize: 'Synthesize the relevant evidence into a concise recommendation.',
}

const MODEL_FALLBACK = "Codex's own default (no Astra model could be read from Codex's list, so no model flag was passed)"

// Codex refuses a family name without a version, so take the newest Astra from
// Codex's own model list. Listing starts no turn and uses no quota.
async function newestAstra(): Promise<string | null> {
  try {
    const proc = Bun.spawn([CODEX_BIN, 'debug', 'models'], { stdin: 'ignore', stdout: 'pipe', stderr: 'ignore', timeout: 15_000 })
    const output = new Response(proc.stdout).text()
    if ((await proc.exited) !== 0) return null
    const { models } = JSON.parse(await output) as { models: Array<{ slug: string; visibility?: string }> }
    const slugs = models.filter(m => m.visibility !== 'hide' && /^gpt-[\d.]+-astra$/.test(m.slug)).map(m => m.slug)
    return slugs.sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1) ?? null
  } catch {
    return null
  }
}

function wingmanPrompt(mode: string, message: string): string {
  return `${WINGMAN_MODES[mode] ?? WINGMAN_MODES['open-question']}\n\nUser message:\n${message}\n`
}

export async function wingmanAsk(args: JsonObject) {
  const session = requiredString(args, 'session')
  const message = requiredString(args, 'message')
  const mode = optionalString(args.mode) ?? 'open-question'
  const prompt = wingmanPrompt(mode, message)
  const fresh = asObject(args.new)
  let record = maybeLoadSession(RT, session)

  if (Object.keys(fresh).length > 0) {
    const replace = optionalBoolean(args.replace)
    const cwd = resolve(expandHome(requiredString(fresh, 'cwd')))
    const model = optionalString(fresh.model) ?? (await newestAstra())
    // Keep the existing low effort; callers can still override effort.
    const effort = parseEffort(fresh.effort, 'low')
    const sandbox = parseSandbox(fresh.sandbox, 'workspace-write')
    // Wingman is a read/dialog co-researcher role, not implementation —
    // network stays off by default. Callers can
    // still opt in per-session if a research task genuinely needs it.
    const network = parseBoolean(fresh.network, false)
    const journalPath = optionalString(fresh.journal) ?? null
    const path = logPath(RT, session, 'wingman')
    const intent = {
      kind: 'codex_fresh' as const,
      session,
      cwd,
      effort,
      sandbox,
      network,
      model,
      journalPath,
      journalMode: mode,
      journalMessage: message,
    }
    reserveSessionName(RT, session, replace)
    let result: Awaited<ReturnType<typeof runForeground>>
    try {
      result = await runForeground(RT, codexFreshArgv(CODEX_BIN, cwd, sandbox, network, effort, model), cwd, prompt, path, intent)
      if (!result.final.ok) clearSessionReservation(RT, session)
    } catch (err) {
      clearSessionReservation(RT, session)
      throw err
    }
    const { run, final } = result
    return content(
      toolText(final.ok ? tailFile(RT, path) : `wingman_ask failed: ${final.error}\n\n## log head\n${headFile(RT, path)}`, {
        session,
        model: model ?? MODEL_FALLBACK,
        codex_session_id: final.codexSessionId,
        duration_ms: run.durationMs,
        exit_code: run.exitCode,
        log_path: path,
      }),
      !final.ok,
    )
  }

  if (!record) throw new Error(`unknown session ${session}; pass new to create it`)
  const path = logPath(RT, session, 'wingman')
  const intent = { kind: 'codex_resume' as const, session, journalMode: mode, journalMessage: message }
  const model = record.model ?? (await newestAstra())
  const { run, final } = await runForeground(RT, codexResumeArgv(CODEX_BIN, record, model), record.cwd, prompt, path, intent)
  record = maybeLoadSession(RT, session) ?? record
  return content(
    toolText(final.ok ? tailFile(RT, path) : `wingman_ask failed: ${final.error}\n\n${tailFile(RT, path)}`, {
      session,
      model: model ?? MODEL_FALLBACK,
      codex_session_id: record.codex_session_id,
      duration_ms: run.durationMs,
      exit_code: run.exitCode,
      log_path: path,
    }),
    !final.ok,
  )
}

export function wingmanSessions(args: JsonObject) {
  const name = optionalString(args.name)
  if (name) return content(JSON.stringify(loadSession(RT, name), null, 2))
  return content(JSON.stringify(listSessions(RT), null, 2))
}

export const wingmanTools = [
  {
    name: 'wingman_ask',
    description: 'Ask or resume a named Codex co-researcher session.',
    inputSchema: {
      type: 'object',
      properties: {
        session: { type: 'string' },
        message: { type: 'string' },
        mode: { type: 'string', enum: ['open-question', 'plan-first-critique', 'ask-first', 'stress-test-my-conclusion', 'synthesize'] },
        new: { type: 'object', properties: { cwd: { type: 'string' }, model: { type: 'string', description: 'Codex model. Defaults to the newest Astra in Codex\'s own list.' }, effort: { type: 'string', enum: ['low', 'medium', 'high', 'xhigh'] }, sandbox: { type: 'string', enum: ['workspace-write', 'danger-full-access'] }, network: { type: 'boolean', description: 'Enable outbound network under workspace-write (default false — wingman is read/dialog by default).' }, journal: { type: 'string' } }, required: ['cwd'] },
        replace: { type: 'boolean' },
      },
      required: ['session', 'message'],
    },
  },
  { name: 'wingman_sessions', description: 'List or inspect wingman sessions.', inputSchema: { type: 'object', properties: { name: { type: 'string' } } } },
]

export { RT as wingmanRuntime }
