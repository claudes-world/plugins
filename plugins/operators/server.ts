#!/usr/bin/env bun

import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js'
import { dirname, join, resolve } from 'path'
import { fileURLToPath } from 'url'
import {
  asObject,
  BunLineStdioTransport,
  content,
  ensureDirs,
  expandHome,
  JsonObject,
  log,
  logPath,
  optionalBoolean,
  optionalString,
  readPromptArg,
  requiredString,
  runForeground,
  Runtime,
  runtimeFromConfig,
  tailFile,
  toolText,
} from './core.ts'

import { wingmanAsk, wingmanRuntime, wingmanSessions, wingmanTools } from './wingman.ts'

const PLUGIN_DIR = dirname(fileURLToPath(import.meta.url))
const CONFIG_PATH = process.env.OPERATORS_CONFIG_PATH ?? join(PLUGIN_DIR, 'config.json')
const AGY_BIN = process.env.OPERATORS_AGY_BIN ?? 'agy'
const RT: Runtime = runtimeFromConfig({
  configPath: CONFIG_PATH,
  stateEnv: 'OPERATORS_STATE_DIR',
  defaultStateDir: '~/.local/state/operators',
})
const AGY_MODELS: Record<string, { model: string; efforts: string[]; defaultEffort: string }> = {
  'gemini-3.1-pro': { model: 'gemini-3.1-pro', efforts: ['low', 'high'], defaultEffort: 'high' },
  'gemini-3.5-flash': { model: 'gemini-3.5-flash', efforts: ['low', 'medium', 'high'], defaultEffort: 'high' },
}

async function agyAsk(args: JsonObject) {
  const model = requiredString(args, 'model')
  const modelConfig = AGY_MODELS[model]
  if (!modelConfig) throw new Error(`agy model not allowed: ${model}`)
  const effort = optionalString(args.effort) ?? modelConfig.defaultEffort
  if (!modelConfig.efforts.includes(effort)) {
    throw new Error(`agy effort not allowed for ${model}: ${effort} (allowed: ${modelConfig.efforts.join(', ')})`)
  }
  const prompt = readPromptArg(args, 'prompt', 'prompt_path')
  const finalPrompt = optionalBoolean(args.raw)
    ? prompt
    : `${prompt.trim()}\n\nDo NOT publish, send messages, or use other side-effect tools. Output only your analysis.`
  const cwd = resolve(expandHome(requiredString(args, 'cwd')))
  const argv = [AGY_BIN, '--model', modelConfig.model]
  const addDirs = Array.isArray(args.add_dirs) ? args.add_dirs.map(String) : []
  for (const dir of addDirs) argv.push('--add-dir', expandHome(dir))
  argv.push('--sandbox', '--dangerously-skip-permissions', '--effort', effort, '-p', finalPrompt)
  const path = logPath(RT, 'agy', 'ask')
  const { run, final } = await runForeground(RT, argv, cwd, '', path, null)
  return content(
    toolText(final.ok ? tailFile(RT, path) : `agy_ask failed: ${final.error}\n\n${tailFile(RT, path)}`, {
      model,
      effort,
      duration_ms: run.durationMs,
      exit_code: run.exitCode,
      log_path: path,
    }),
    !final.ok,
  )
}

const tools = [
  ...wingmanTools,
  { name: 'agy_ask', description: 'One-shot Gemini-only agy dispatch.', inputSchema: { type: 'object', properties: { prompt: { type: 'string' }, prompt_path: { type: 'string' }, model: { type: 'string', enum: Object.keys(AGY_MODELS) }, effort: { type: 'string', enum: ['low', 'high'], description: 'Model-specific effort: gemini-3.1-pro accepts low/high; gemini-3.5-flash accepts low/medium/high. Omitting effort selects the model default.' }, add_dirs: { type: 'array', items: { type: 'string' } }, cwd: { type: 'string' }, raw: { type: 'boolean' } }, required: ['model', 'cwd'] } },
]

// Keep in sync with .claude-plugin/plugin.json — a server advertising a version
// the plugin no longer ships makes deployed behavior impossible to correlate
// with a release.
const mcp = new Server({ name: 'operators', version: '0.4.0' }, { capabilities: { tools: {} } })
mcp.setRequestHandler(ListToolsRequestSchema, async () => ({ tools }))
mcp.setRequestHandler(CallToolRequestSchema, async req => {
  const args = asObject(req.params.arguments)
  try {
    ensureDirs(wingmanTools.some(tool => tool.name === req.params.name) ? wingmanRuntime : RT)
    switch (req.params.name) {
      case 'wingman_ask':
        return await wingmanAsk(args)
      case 'wingman_sessions':
        return wingmanSessions(args)
      case 'agy_ask':
        return await agyAsk(args)
      default:
        return content(`unknown tool: ${req.params.name}`, true)
    }
  } catch (err) {
    return content(`${req.params.name} failed: ${err instanceof Error ? err.message : String(err)}`, true)
  }
})

await mcp.connect((process.env.OPERATORS_TEST_TRANSPORT === 'bun-line' ? new BunLineStdioTransport() : new StdioServerTransport()) as never)
log('operators', `ready state=${RT.stateDir}`)
