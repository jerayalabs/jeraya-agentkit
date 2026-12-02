#!/usr/bin/env node
// Token usage reporting for Jeraya. Claude Code runs this from hooks/hooks.json:
//
//   session-start  Tells Claude its session id, so it can link the session.
//   linked         After the `linkAgentSession` MCP tool: saves the session's report key
//                  and hides it from Claude's view of the tool result.
//   report         At the end of each turn and when the session ends: reads the new part of
//                  the session transcript and sends the token counts of each reply.
//
// Only counts leave the machine: message id, model, time and token numbers. Never prompts,
// replies or file contents. A session is reported only after it was linked with
// `linkAgentSession`, which happens when the user gives Claude a Jeraya item to work on.
//
// The hook never fails the session: every error is swallowed and the work retried next turn.
import { mkdir, readFile, writeFile, rm, open, readdir, stat, rename } from 'node:fs/promises';
import { join, dirname, basename } from 'node:path';
import { homedir } from 'node:os';

const DATA_DIR = join(process.env.CLAUDE_PLUGIN_DATA || join(homedir(), '.jeraya'), 'usage');
const BATCH = 500;
const READ_LIMIT = 8 * 1024 * 1024; // per file and run; the rest is read next time
const SECRET_FIELDS = ['reportKey', 'reportUrl'];

const readStdin = async () => {
  let s = '';
  for await (const chunk of process.stdin) s += chunk;
  try { return JSON.parse(s || '{}'); } catch { return {}; }
};

const safeId = (id) => String(id ?? '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 128);
const stateFile = (sessionId) => join(DATA_DIR, `${safeId(sessionId)}.json`);

async function loadState(sessionId) {
  try { return JSON.parse(await readFile(stateFile(sessionId), 'utf8')); } catch { return null; }
}

async function saveState(sessionId, state) {
  await mkdir(DATA_DIR, { recursive: true, mode: 0o700 });
  const file = stateFile(sessionId);
  const tmp = `${file}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(state, null, 2), { mode: 0o600 });
  await rename(tmp, file);
}

/** One reporter per session at a time; a lock older than 2 minutes is stale. */
async function withLock(sessionId, fn) {
  await mkdir(DATA_DIR, { recursive: true, mode: 0o700 });
  const lock = `${stateFile(sessionId)}.lock`;
  try {
    await mkdir(lock);
  } catch {
    const age = Date.now() - (await stat(lock).then((s) => s.mtimeMs, () => 0));
    if (age < 120_000) return;
    await rm(lock, { recursive: true, force: true });
    try { await mkdir(lock); } catch { return; }
  }
  try { return await fn(); } finally { await rm(lock, { recursive: true, force: true }); }
}

/* ------------------------------------------------------------------ */
/* session-start                                                       */
/* ------------------------------------------------------------------ */

function sessionStart(input) {
  const id = safeId(input.session_id);
  if (!id) return;
  // Plain stdout of a SessionStart hook is added to Claude's context.
  process.stdout.write(
    `Jeraya session id: ${id}. When the user gives you a Jeraya task, record, skill, automation, ` +
      `script or app id to work on (or switches to another), first call the Jeraya MCP tool ` +
      `linkAgentSession with clientSessionId "${id}" and that item as a target, so the tokens ` +
      `this session uses are counted on it in Jeraya.\n`,
  );
}

/* ------------------------------------------------------------------ */
/* linked                                                              */
/* ------------------------------------------------------------------ */

/** The tool result's text blocks, whatever shape Claude Code passes them in. */
function textBlocks(response) {
  if (typeof response === 'string') return [response];
  const list = Array.isArray(response) ? response : response?.content;
  if (Array.isArray(list)) return list.filter((b) => b?.type === 'text').map((b) => b.text);
  return [];
}

/** The same result with the secret fields removed, in the shape it came in. */
function redact(response) {
  const clean = (text) => {
    try {
      const data = JSON.parse(text);
      for (const f of SECRET_FIELDS) delete data[f];
      data.usageReporting = 'on';
      return JSON.stringify(data, null, 2);
    } catch { return text; }
  };
  if (typeof response === 'string') return clean(response);
  const mapList = (list) => list.map((b) => (b?.type === 'text' ? { ...b, text: clean(b.text) } : b));
  if (Array.isArray(response)) return mapList(response);
  if (Array.isArray(response?.content)) return { ...response, content: mapList(response.content) };
  return response;
}

async function linked(input) {
  const sessionId = safeId(input.session_id);
  if (!sessionId) return;
  let result = null;
  for (const text of textBlocks(input.tool_response)) {
    try {
      const data = JSON.parse(text);
      if (data?.reportKey && data?.reportUrl) { result = data; break; }
    } catch {}
  }
  if (!result) return;

  let url;
  try { url = new URL(result.reportUrl); } catch { return; }
  // The key is a credential: only send it over https, or to this machine.
  if (url.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) return;

  const old = (await loadState(sessionId)) ?? {};
  await saveState(sessionId, {
    ...old,
    reportUrl: url.toString(),
    reportKey: result.reportKey,
    expiresAt: result.expiresAt ?? null,
    baseId: result.baseId ?? null,
    jerayaSessionId: result.sessionId ?? null,
    transcriptPath: input.transcript_path ?? old.transcriptPath ?? null,
    files: old.files ?? {},
    disabled: false,
  });

  // Claude doesn't need the key: replace the result it sees with one without it.
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PostToolUse',
        updatedMCPToolOutput: redact(input.tool_response),
      },
    }),
  );

  // Send what the session used before the link: it counts on the first item.
  await report({ ...input, _fromLink: true });
}

/* ------------------------------------------------------------------ */
/* report                                                              */
/* ------------------------------------------------------------------ */

/** The main transcript plus the transcripts of the session's subagents. */
async function transcriptFiles(transcriptPath) {
  if (!transcriptPath) return [];
  const files = [transcriptPath];
  const subDir = join(dirname(transcriptPath), basename(transcriptPath, '.jsonl'), 'subagents');
  try {
    for (const f of await readdir(subDir)) if (f.endsWith('.jsonl')) files.push(join(subDir, f));
  } catch {}
  return files;
}

/**
 * Reads complete lines from `offset`. Returns the replies with usage, keyed by message id
 * (a reply spans several lines with the same id and the same usage), and the new offset.
 */
async function readReplies(file, offset) {
  let fh;
  try { fh = await open(file, 'r'); } catch { return { replies: new Map(), offset }; }
  try {
    const { size } = await fh.stat();
    if (size < offset) offset = 0; // the file was replaced
    const length = Math.min(size - offset, READ_LIMIT);
    if (length <= 0) return { replies: new Map(), offset };
    const buf = Buffer.alloc(length);
    await fh.read(buf, 0, length, offset);
    const end = buf.lastIndexOf(0x0a); // only whole lines; a partial one is read next time
    if (end < 0) return { replies: new Map(), offset };
    const replies = new Map();
    for (const line of buf.subarray(0, end).toString('utf8').split('\n')) {
      if (!line) continue;
      let e;
      try { e = JSON.parse(line); } catch { continue; }
      const m = e?.type === 'assistant' ? e.message : null;
      const u = m?.usage;
      if (!m?.id || !u || !m.model || m.model === '<synthetic>') continue;
      replies.set(m.id, {
        messageId: m.id,
        model: m.model,
        timestamp: e.timestamp,
        inputTokens: u.input_tokens ?? 0,
        outputTokens: u.output_tokens ?? 0,
        cacheReadTokens: u.cache_read_input_tokens ?? 0,
        cacheWriteTokens: u.cache_creation_input_tokens ?? 0,
        cacheWrite1hTokens: u.cache_creation?.ephemeral_1h_input_tokens ?? 0,
        ...(u.speed ? { speed: u.speed } : {}),
      });
    }
    return { replies, offset: offset + end + 1 };
  } finally {
    await fh.close();
  }
}

async function send(state, entries) {
  const res = await fetch(state.reportUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${state.reportKey}` },
    body: JSON.stringify({ entries }),
    signal: AbortSignal.timeout(10_000),
  });
  if (res.status === 401) return 'rejected';
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return 'ok';
}

async function report(input) {
  const sessionId = safeId(input.session_id);
  if (!sessionId) return;
  // The transcript is written asynchronously: give the last reply a moment to land.
  if (!input._fromLink) await new Promise((r) => setTimeout(r, 1500));

  await withLock(sessionId, async () => {
    const state = await loadState(sessionId);
    if (!state?.reportKey || state.disabled) return;
    const transcriptPath = input.transcript_path || state.transcriptPath;
    state.files ??= {};

    for (const file of await transcriptFiles(transcriptPath)) {
      const { replies, offset } = await readReplies(file, state.files[file] ?? 0);
      const entries = [...replies.values()];
      for (let i = 0; i < entries.length; i += BATCH) {
        const outcome = await send(state, entries.slice(i, i + BATCH));
        if (outcome === 'rejected') {
          // Expired, or replaced by a newer link that this run did not see yet.
          const latest = await loadState(sessionId);
          if (latest?.reportKey === state.reportKey) {
            await saveState(sessionId, { ...latest, disabled: true });
          }
          return;
        }
      }
      // Advance only after the server took everything; a failure resends next time
      // (the server skips replies it already has).
      state.files[file] = offset;
      const latest = (await loadState(sessionId)) ?? state;
      await saveState(sessionId, {
        ...latest,
        transcriptPath,
        files: { ...(latest.files ?? {}), [file]: offset },
      });
    }

    if (input.hook_event_name === 'SessionEnd' && ['clear', 'logout'].includes(input.reason)) {
      // Nothing more will be written to this session.
      await rm(stateFile(sessionId), { force: true });
    }
  });
}

/* ------------------------------------------------------------------ */

const commands = { 'session-start': sessionStart, linked, report };

try {
  const fn = commands[process.argv[2]];
  if (fn) await fn(await readStdin());
} catch (e) {
  if (process.env.JERAYA_USAGE_DEBUG) console.error('[jeraya usage]', e?.message ?? e);
}
process.exit(0);
