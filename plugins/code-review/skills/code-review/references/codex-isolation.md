# Isolate a Codex reviewer

Filesystem read-only mode does not constrain external MCP/apps or startup
instructions. Initialize this trusted launcher once per run, before reading
contestant instructions. Use the same array for every Codex leg, including
constraint review. Keep ordinary subscription authentication; do not copy
credentials, rewrite user configuration or select a metered provider.

Set `REVIEW_RUN_DIR` to the fresh local, comparison or swarm run directory.
The runner directory must be outside contestant repositories, with no project
`.codex` configuration in its ancestors. Source is supplied by absolute path in
the staged brief, never by making an untrusted repository the CLI working root.
Check current CLI help for the flags below; unsupported isolation is failed
coverage, not permission to remove a safeguard.

```bash
mkdir -p "$REVIEW_RUN_DIR/runner"
CODEX_REVIEW_CWD="$REVIEW_RUN_DIR/runner"
CODEX_REVIEW_ARGS=(--disable apps --disable plugins
  --disable hooks --disable plugin_hooks
  -c project_doc_max_bytes=0 -c skills.include_instructions=false
  --enable skip_host_skill_discovery)

# Enumerate names only, without retaining or printing MCP credentials. Disable
# all configured servers while retaining their transport definitions. This is
# metadata discovery; no server is started.
if ! (set -o pipefail
  cd "$CODEX_REVIEW_CWD"
  codex "${CODEX_REVIEW_ARGS[@]}" mcp list --json | python3 -c '
import json,re,sys
for server in json.load(sys.stdin):
    name = server["name"]
    assert re.fullmatch(r"[A-Za-z0-9_-]+", name), "Server name needs an isolated runtime"
    print("mcp_servers." + name + ".enabled=false")
' > "$REVIEW_RUN_DIR/mcp-disable.txt"
); then
  echo "Cannot enumerate external servers; reviewer isolation failed." >&2
  exit 1
fi
while IFS= read -r override; do
  CODEX_REVIEW_ARGS+=(-c "$override")
done < "$REVIEW_RUN_DIR/mcp-disable.txt"
# Verify effective enablement; emit no server configuration or credentials.
if ! (set -o pipefail
  cd "$CODEX_REVIEW_CWD"
  codex "${CODEX_REVIEW_ARGS[@]}" mcp list --json | python3 -c '
import json,sys
assert all(not server["enabled"] for server in json.load(sys.stdin)), "External server remains enabled"
'
); then
  echo "External tools remain enabled; reviewer isolation failed." >&2
  exit 1
fi
```

Pass `--skip-git-repo-check --ignore-rules "${CODEX_REVIEW_ARGS[@]}"` to `codex exec`, with read-only sandbox,
approval policy `never`, and `-C "$CODEX_REVIEW_CWD"`. The skip flag permits
this deliberately neutral, non-repository runner without trusting a contestant. The staged brief names the
absolute source snapshot paths. The trusted user configuration retains subscription authentication and transport
definitions while invocation overrides disable its external tools and hooks.
Project discovery is avoided by the neutral working directory, and automatic
project instructions are suppressed explicitly.
Do not add write directories or enable external tools for a reviewer. Managed
policy still applies; if it requires an external tool or overrides these
restrictions, use an approved isolated runtime or report incomplete coverage.

See the official [configuration schema](https://github.com/openai/codex/blob/main/codex-rs/core/config.schema.json)
for the configuration keys. CLI flag availability is checked against installed
`codex exec --help`; do not infer safety from a read-only sandbox alone.
