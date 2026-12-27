#!/usr/bin/env bash
set -euo pipefail

PLUGIN_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STATE="${OPERATORS_TEST_STATE:-$(mktemp -d "${TMPDIR:-/tmp}/operators-harness.XXXXXX")}"
TRACE="$STATE/stub-trace.jsonl"
WORK="$STATE/work"
HARNESS="$STATE/harness.mjs"

mkdir -p "$STATE" "$WORK"
touch "$TRACE"
(cd "$PLUGIN_DIR" && bun test core.guard.test.ts)

cat > "$HARNESS" <<'JS'
import { readFileSync } from 'fs'
import { join } from 'path'
const pluginDir = process.env.PLUGIN_DIR, state = process.env.OPERATORS_STATE_DIR, tracePath = process.env.OPERATORS_STUB_TRACE, work = process.env.OPERATORS_WORK
function assert(c,m){ if(!c) throw new Error(m) }
function text(r){ return r.content?.[0]?.text ?? '' }
function events(){ const raw=readFileSync(tracePath,'utf8').trim(); return raw?raw.split('\n').map(JSON.parse):[] }
function last(t){ return events().filter(e=>e.tool===t).at(-1) }
async function rpc(method, params={}, timeoutMs=60000){
  const input=[JSON.stringify({jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'operators-harness',version:'0.0.1'}}}),JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized',params:{}}),JSON.stringify({jsonrpc:'2.0',id:2,method,params})].join('\n')+'\n'
  const p=Bun.spawn(['bun','server.bundle.js'],{cwd:pluginDir,stdin:new Blob([input]),stdout:'pipe',stderr:'pipe',env:{...process.env,OPERATORS_TEST_TRANSPORT:'bun-line',OPERATORS_STATE_DIR:state,WINGMAN_STATE_DIR:join(state,'wingman'),OPERATORS_AGY_BIN:join(pluginDir,'test-stubs/agy'),OPERATORS_STUB_TRACE:tracePath}})
  let timer; const status=await Promise.race([p.exited.then(()=> 'exited'), new Promise(r=>timer=setTimeout(()=>r('timeout'),timeoutMs))]); clearTimeout(timer)
  if(status==='timeout'){ p.kill(); throw new Error(`timeout ${method}`) }
  const out=await new Response(p.stdout).text(), err=await new Response(p.stderr).text(); if(err.trim()) process.stderr.write(err)
  const resp=out.trim().split('\n').filter(Boolean).map(JSON.parse).find(x=>x.id===2); if(!resp) throw new Error(`missing response ${method}: ${out}`); if(resp.error) throw new Error(resp.error.message); return resp.result
}
const callTool=(name,args,timeout)=>rpc('tools/call',{name,arguments:args},timeout)

const listed=await rpc('tools/list')
assert(listed.tools.map(t=>t.name).join()==='wingman_ask,wingman_sessions,agy_ask','unexpected tool list')
const agyEffortSchema=listed.tools.find(t=>t.name==='agy_ask')?.inputSchema?.properties?.effort
assert(JSON.stringify(agyEffortSchema?.enum)===JSON.stringify(['low','high']),'agy effort schema must advertise only values accepted by every model')
assert(agyEffortSchema?.description?.includes('gemini-3.5-flash accepts low/medium/high'),'agy effort schema missing per-model detail')
const source=readFileSync(join(pluginDir,'server.ts'),'utf8'); assert(!source.includes("sh', '-c")&&!source.includes("bash', '-c")&&!source.includes('shell: true'),'shell construction found')
let res=await callTool('agy_ask',{prompt:'Analyze this.',model:'gemini-3.5-flash',cwd:work,add_dirs:[work]}); assert(!res.isError,`agy failed ${text(res)}`); let ev=last('agy'); assert(ev.cwd===work,'agy cwd'); assert(ev.argv.includes('gemini-3.5-flash'),'agy model'); assert(ev.argv.includes('--effort'),'agy effort flag absent'); assert(ev.argv[ev.argv.indexOf('--effort')+1]==='high','agy default effort'); assert(ev.argv.indexOf('--effort')<ev.argv.indexOf('-p'),'agy effort order'); assert(ev.argv.at(-1).includes('Do NOT publish'),'guardrail'); assert(text(res).includes('effort: high'),'agy effort metadata')
res=await callTool('agy_ask',{prompt:'Analyze flash.',model:'gemini-3.5-flash',effort:'medium',cwd:work}); assert(!res.isError,`agy flash medium effort failed ${text(res)}`); ev=last('agy'); assert(ev.argv[ev.argv.indexOf('--effort')+1]==='medium','agy flash medium effort')
res=await callTool('agy_ask',{prompt:'Analyze pro.',model:'gemini-3.1-pro',effort:'low',cwd:work}); assert(!res.isError,`agy explicit effort failed ${text(res)}`); ev=last('agy'); assert(ev.argv.includes('--effort'),'agy explicit effort flag absent'); assert(ev.argv[ev.argv.indexOf('--effort')+1]==='low','agy explicit effort')
const before=events().filter(e=>e.tool==='agy').length; res=await callTool('agy_ask',{prompt:'Invalid effort.',model:'gemini-3.1-pro',effort:'medium',cwd:work}); assert(res.isError&&text(res).includes('allowed: low, high'),'agy invalid effort accepted'); assert(events().filter(e=>e.tool==='agy').length===before,'agy invalid effort spawned')
res=await callTool('agy_ask',{prompt:'Analyze this.',model:'gemini-3.5-flash'}); assert(res.isError&&text(res).includes('cwd'),'agy cwd required')
res=await callTool('agy_ask',{prompt:'Bad.',model:'codex-model'}); assert(res.isError,'agy reject')
console.log('operators harness: all assertions passed')
JS

PLUGIN_DIR="$PLUGIN_DIR" OPERATORS_STATE_DIR="$STATE/state" OPERATORS_STUB_TRACE="$TRACE" OPERATORS_WORK="$WORK" bun "$HARNESS"
echo "Scratch state: $STATE"

bash "$PLUGIN_DIR/wingman-test-harness.sh"
