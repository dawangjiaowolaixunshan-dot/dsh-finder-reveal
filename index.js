import { execFile } from "node:child_process";
import { appendFileSync, createReadStream, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, extname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const name = "dsh-finder-reveal";
export const inject = ["commands"];

const __pluginDir = dirname(fileURLToPath(import.meta.url));
function writePluginLog(msg, detail) {
  try {
    const line = `[${new Date().toISOString()}] [dsh-finder-reveal] ${msg}${detail ? " " + JSON.stringify(detail) : ""}\n`;
    appendFileSync(join(__pluginDir, "runtime.log"), line, "utf8");
  } catch {}
}

/**
 * Normalize a raw path/URL from the DSH UI into a local absolute path.
 * Handles `file://`, URL encoding, `~` home prefix, and line/column suffixes
 * such as `#L10-L20` or `:42:8`.
 */
export function normalizeLocalPath(rawInput) {
  if (typeof rawInput !== "string") return "";
  let s = rawInput.trim();
  if (!s) return "";

  // Strip surrounding quotes or angle brackets often present in Markdown/CLI text.
  if (
    (s.startsWith("<") && s.endsWith(">")) ||
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'")) ||
    (s.startsWith("`") && s.endsWith("`"))
  ) {
    s = s.slice(1, -1).trim();
  }

  // Strip fragment / query (#L12-L34, ?foo=bar) before decoding file:// URLs.
  const hashIdx = s.indexOf("#");
  if (hashIdx >= 0) s = s.slice(0, hashIdx);
  const queryIdx = s.indexOf("?");
  if (queryIdx >= 0) s = s.slice(0, queryIdx);

  if (/^file:\/\//i.test(s)) {
    try {
      s = fileURLToPath(s);
    } catch {
      s = decodeURIComponent(s.replace(/^file:\/\//i, ""));
    }
  } else {
    try {
      if (/%[0-9A-Fa-f]{2}/.test(s)) s = decodeURIComponent(s);
    } catch {
      // Keep original string if percent-decoding fails.
    }
  }

  // Strip trailing :line or :line-end or :line:col (only when not a Windows drive prefix).
  s = s.replace(/:(\d+)(?:[-–:]\d+)*$/, "").trim();

  if (s === "~") {
    s = homedir();
  } else if (s.startsWith("~/")) {
    s = resolve(homedir(), s.slice(2));
  }

  if (!s || !isAbsolute(s)) return "";
  return s;
}

/**
 * Resolve an existing target path; if the file was deleted/moved but its parent
 * folder still exists, reveal falls back to the nearest existing ancestor.
 */
export function resolveExistingTarget(rawPath, { reveal = true, exists = existsSync } = {}) {
  const normalized = normalizeLocalPath(rawPath);
  if (!normalized) return { ok: false, error: "无效的本地路径" };
  if (exists(normalized)) return { ok: true, path: normalized, fallbackParent: false };
  if (reveal) {
    let cur = dirname(normalized);
    for (let depth = 0; depth < 3 && cur && cur !== "/"; depth++) {
      if (exists(cur)) return { ok: true, path: cur, fallbackParent: true };
      cur = dirname(cur);
    }
  }
  return { ok: false, error: `文件不存在：${normalized}` };
}

function defaultRunOpener(targetPath, reveal) {
  return new Promise((resolvePromise) => {
    const cmd = process.platform === "darwin" ? "open" : process.platform === "win32" ? "explorer" : "xdg-open";
    const args =
      process.platform === "darwin"
        ? reveal
          ? ["-R", targetPath]
          : [targetPath]
        : process.platform === "win32"
          ? reveal
            ? [`/select,${targetPath}`]
            : [targetPath]
          : [reveal ? dirname(targetPath) : targetPath];

    execFile(cmd, args, { timeout: 10_000 }, (err) => {
      if (err) {
        resolvePromise({ ok: false, error: err.message || `无法启动 ${cmd}` });
      } else {
        resolvePromise({ ok: true });
      }
    });
  });
}

function isAllowedOrigin(req) {
  const origin = req.headers?.origin;
  if (!origin) return true;
  if (origin === "null" || origin.startsWith("dsh-app://")) return true;
  try {
    const parsed = new URL(origin);
    return parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1" || parsed.hostname === "::1";
  } catch {
    return false;
  }
}

export async function handleOpenRequest(req, res, { runOpener = defaultRunOpener, exists = existsSync } = {}) {
  const json = (status, body) => {
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(body));
  };

  if ((req.method || "GET").toUpperCase() !== "POST") {
    return json(405, { ok: false, error: "仅支持 POST 请求" });
  }
  if (!isAllowedOrigin(req)) {
    return json(403, { ok: false, error: "拒绝跨站调用" });
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(req.url || "/", "http://127.0.0.1");
  } catch {
    return json(400, { ok: false, error: "请求地址无效" });
  }

  const rawPath = parsedUrl.searchParams.get("path") || "";
  const reveal = parsedUrl.searchParams.get("reveal") !== "0";
  const resolved = resolveExistingTarget(rawPath, { reveal, exists });
  if (!resolved.ok) {
    return json(404, { ok: false, error: resolved.error });
  }

  const launched = await runOpener(resolved.path, reveal);
  if (!launched.ok) {
    return json(500, { ok: false, error: launched.error });
  }
  return json(200, {
    ok: true,
    path: resolved.path,
    fallbackParent: resolved.fallbackParent,
  });
}

const PREVIEWABLE_MIME = {
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".xhtml": "text/html; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
  ".mp4": "video/mp4",
  ".m4v": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
  ".mkv": "video/x-matroska",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".ogg": "audio/ogg",
  ".flac": "audio/flac",
};
const MAX_WEB_PREVIEW_BYTES = 32 * 1024 * 1024;
const MAX_MEDIA_PREVIEW_BYTES = 1024 * 1024 * 1024; // 1 GiB for local streaming

export function handleViewRequest(
  req,
  res,
  { exists = existsSync, readFile = readFileSync, stat = statSync, createStream = createReadStream } = {},
) {
  const sendText = (status, text) => {
    res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(text);
  };

  if ((req.method || "GET").toUpperCase() !== "GET") {
    return sendText(405, "仅支持 GET 请求");
  }
  if (!isAllowedOrigin(req)) {
    return sendText(403, "拒绝跨站访问");
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(req.url || "/", "http://127.0.0.1");
  } catch {
    return sendText(400, "请求地址无效");
  }

  const normalized = normalizeLocalPath(parsedUrl.searchParams.get("path") || "");
  if (!normalized) return sendText(400, "无效的本地路径");
  const ext = extname(normalized).toLowerCase();
  const mime = PREVIEWABLE_MIME[ext];
  if (!mime) {
    return sendText(403, "暂不支持此文件类型的内置预览");
  }
  if (!exists(normalized)) return sendText(404, `文件不存在：${normalized}`);

  try {
    const info = stat(normalized);
    const isMedia = mime.startsWith("video/") || mime.startsWith("audio/");
    const maxBytes = isMedia ? MAX_MEDIA_PREVIEW_BYTES : MAX_WEB_PREVIEW_BYTES;
    if (!info.isFile() || info.size > maxBytes) {
      return sendText(413, "文件过大或不是普通文件");
    }

    if (isMedia) {
      const total = info.size;
      const rangeHeader = req.headers?.range;
      if (typeof rangeHeader === "string" && rangeHeader.startsWith("bytes=")) {
        const [startStr, endStr] = rangeHeader.replace(/^bytes=/, "").split("-");
        const start = Number.parseInt(startStr, 10);
        const end = endStr ? Math.min(Number.parseInt(endStr, 10), total - 1) : total - 1;
        if (!Number.isFinite(start) || start < 0 || start >= total || end < start) {
          res.writeHead(416, { "Content-Range": `bytes */${total}` });
          res.end();
          return;
        }
        res.writeHead(206, {
          "Content-Type": mime,
          "Content-Range": `bytes ${start}-${end}/${total}`,
          "Accept-Ranges": "bytes",
          "Content-Length": String(end - start + 1),
          "Cache-Control": "no-store",
        });
        createStream(normalized, { start, end }).pipe(res);
        return;
      }
      res.writeHead(200, {
        "Content-Type": mime,
        "Accept-Ranges": "bytes",
        "Content-Length": String(total),
        "Cache-Control": "no-store",
      });
      createStream(normalized).pipe(res);
      return;
    }

    const content = readFile(normalized);
    res.writeHead(200, {
      "Content-Type": mime,
      "Cache-Control": "no-store",
    });
    res.end(content);
  } catch (err) {
    return sendText(500, `读取失败：${String(err)}`);
  }
}

function defaultRunZip(sourcePath, zipPath) {
  return new Promise((resolvePromise) => {
    if (process.platform === "darwin") {
      execFile("ditto", ["-c", "-k", "--sequesterRsrc", "--keepParent", sourcePath, zipPath], { timeout: 60_000 }, (err) => {
        if (err) resolvePromise({ ok: false, error: err.message || "压缩失败" });
        else resolvePromise({ ok: true });
      });
    } else {
      execFile("zip", ["-r", "-q", zipPath, sourcePath], { timeout: 60_000 }, (err) => {
        if (err) resolvePromise({ ok: false, error: err.message || "压缩失败" });
        else resolvePromise({ ok: true });
      });
    }
  });
}

export async function handleZipRequest(req, res, { exists = existsSync, runZip = defaultRunZip, runOpener = defaultRunOpener } = {}) {
  const json = (status, body) => {
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(body));
  };
  if ((req.method || "GET").toUpperCase() !== "POST") return json(405, { ok: false, error: "仅支持 POST 请求" });
  if (!isAllowedOrigin(req)) return json(403, { ok: false, error: "拒绝跨站调用" });
  let parsedUrl;
  try {
    parsedUrl = new URL(req.url || "/", "http://127.0.0.1");
  } catch {
    return json(400, { ok: false, error: "请求地址无效" });
  }
  const sourcePath = normalizeLocalPath(parsedUrl.searchParams.get("path") || "");
  if (!sourcePath || !exists(sourcePath)) return json(404, { ok: false, error: `文件不存在：${sourcePath}` });
  const zipPath = `${sourcePath}.zip`;
  const zipped = await runZip(sourcePath, zipPath);
  if (!zipped.ok) return json(500, { ok: false, error: zipped.error });
  await runOpener(zipPath, true);
  return json(200, { ok: true, zipPath });
}

const GREETING_ONLY_RE = /^(?:你好|您好|hi|hello|hey|在吗|在不在|哈喽|早上好|下午好|晚上好|测试|test)[!！?？。\s]*$/i;
const FILLER_PREFIX_RE = /^(?:(?:请|麻烦|可以|能不能|帮我|帮忙|我想|我要|我想让你|请你|给我|咱|咱们|再来|顺便|还有|另外|问一下|请问|看一下|看看|这个|那个|这里|这里面|把)[，,、\s]*)+/;

export function cleanGeneratedTitle(raw) {
  if (typeof raw !== "string") return "";
  let s = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length > 0) || "";
  s = s
    .replace(/^(?:标题|主题|中心思想|会话标题|Title|Topic)\s*[:：\-—]\s*/i, "")
    .replace(/^["'“”‘’《》「」『』【】\[\]`*\-•\d.\s]+/, "")
    .replace(/["'“”‘’《》「」『』【】\[\]`。！？!?,，；;:\s]+$/, "")
    .replace(/\s+/g, " ")
    .trim();
  if (s.length > 26) s = s.slice(0, 26).trim();
  return s;
}

export function fallbackSummarizeTitle(userText = "", assistantText = "") {
  const stripNoise = (t) =>
    String(t || "")
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/https?:\/\/\S+/g, " ")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[*#_>~]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  const uClean = stripNoise(userText).replace(FILLER_PREFIX_RE, "").trim();
  if (uClean.length >= 6 && !GREETING_ONLY_RE.test(uClean)) {
    const firstClause = uClean.split(/[。！？!?\n]/)[0].trim();
    const candidate = cleanGeneratedTitle(firstClause.length >= 4 ? firstClause : uClean);
    if (candidate.length >= 4) return candidate.slice(0, 20);
  }

  // When user's first message is vague ("看看这个" / screenshot only), extract core heading from assistant's reply.
  const headingMatch = String(assistantText || "").match(/^#{1,3}\s+([^\n]{4,36})/m);
  if (headingMatch) {
    const h = cleanGeneratedTitle(headingMatch[1]);
    if (h.length >= 4) return h.slice(0, 20);
  }
  const aClean = stripNoise(assistantText).replace(FILLER_PREFIX_RE, "").trim();
  if (aClean.length >= 4) {
    const firstClause = aClean.split(/[。！？!?\n]/)[0].trim();
    const candidate = cleanGeneratedTitle(firstClause);
    if (candidate.length >= 4) return candidate.slice(0, 20);
  }
  return cleanGeneratedTitle(uClean || aClean).slice(0, 20);
}

function extractTextFromContent(content) {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((block) => {
        if (typeof block === "string") return block;
        if (block && block.type === "text" && typeof block.text === "string") return block.text;
        return "";
      })
      .filter(Boolean)
      .join("\n");
  }
  return "";
}

export function extractSessionDialogSnippet(session) {
  const rawEvents =
    typeof session?.snapshotEvents === "function"
      ? session.snapshotEvents()
      : Array.isArray(session?.events)
        ? session.events
        : Array.isArray(session?.log)
          ? session.log
          : typeof session?.getEvents === "function"
            ? session.getEvents()
            : [];
  const rawMessages = Array.isArray(session?.messages) ? session.messages : [];

  const userMsgs = [];
  const assistantMsgs = [];
  let turnCount = 0;

  for (const ev of rawEvents) {
    if (!ev || typeof ev !== "object") continue;
    if (ev.type === "turn/end") {
      turnCount++;
      continue;
    }
    if (ev.type === "user/message" || ev.type === "message/user") {
      const srcKind = ev.data?.source?.kind ?? ev.source?.kind;
      if (srcKind && srcKind !== "user") continue;
      const text = extractTextFromContent(ev.data?.content ?? ev.data?.message?.content ?? ev.content ?? ev.text).trim();
      if (text && !text.startsWith("/")) userMsgs.push(text);
      continue;
    }
    if (ev.type === "assistant/message" || ev.type === "message/assistant") {
      const text = extractTextFromContent(ev.data?.content ?? ev.data?.message?.content ?? ev.content ?? ev.text).trim();
      if (text) assistantMsgs.push(text);
      continue;
    }
    const msg = ev.message || ev.data?.message || ev.payload?.message;
    if (msg && typeof msg === "object") {
      const role = msg.role;
      const text = extractTextFromContent(msg.content).trim();
      if (!text || text.startsWith("/")) continue;
      if (role === "user") userMsgs.push(text);
      else if (role === "assistant") assistantMsgs.push(text);
    }
  }

  if (userMsgs.length === 0 && assistantMsgs.length === 0 && rawMessages.length > 0) {
    for (const msg of rawMessages) {
      const text = extractTextFromContent(msg?.content).trim();
      if (!text || text.startsWith("/")) continue;
      if (msg.role === "user") userMsgs.push(text);
      else if (msg.role === "assistant") assistantMsgs.push(text);
    }
    if (turnCount === 0 && assistantMsgs.length > 0) turnCount = assistantMsgs.length;
  }

  return {
    userText: userMsgs.slice(0, 2).join("\n").slice(0, 500),
    assistantText: assistantMsgs.slice(0, 2).join("\n").slice(0, 600),
    turnCount,
    firstUserIsGreeting: userMsgs.length > 0 && (userMsgs[0].length < 6 || GREETING_ONLY_RE.test(userMsgs[0])),
  };
}

async function pickTitleModel(llm, preferredProvider, preferredModel) {
  if (preferredProvider && preferredModel) {
    return { provider: preferredProvider, model: preferredModel };
  }
  try {
    const models =
      typeof llm?.listModels === "function"
        ? await llm.listModels()
        : typeof llm?.discoverModels === "function"
          ? await llm.discoverModels()
          : [];
    const list = Array.isArray(models) ? models : [];
    const preferIds = ["gemini-4-neon", "gemini-4-hydrogen", "gemini-3.8-flash", "gemini-2.5-flash"];
    for (const wanted of preferIds) {
      const hit = list.find(
        (m) =>
          m &&
          m.provider === "antigravity" &&
          (m.id === wanted || m.model === wanted),
      );
      if (hit) return { provider: hit.provider, model: hit.id || hit.model };
    }
    const agyAny = list.find((m) => m && m.provider === "antigravity" && (m.id || m.model));
    if (agyAny) return { provider: agyAny.provider, model: agyAny.id || agyAny.model };
    const anyModel = list.find((m) => m && m.provider && (m.id || m.model));
    if (anyModel) return { provider: anyModel.provider, model: anyModel.id || anyModel.model };
  } catch {}
  return {
    provider: preferredProvider || "antigravity",
    model: preferredModel || "gemini-4-hydrogen",
  };
}

function extractChunkText(chunk) {
  if (typeof chunk === "string") return chunk;
  if (!chunk || typeof chunk !== "object") return "";
  if (
    chunk.type === "thinking" ||
    chunk.type === "thinking_delta" ||
    chunk.type === "thinking-delta" ||
    chunk.type === "reasoning" ||
    chunk.type === "reasoning_delta" ||
    chunk.type === "reasoning-delta"
  ) {
    return "";
  }
  if (typeof chunk.text === "string") return chunk.text;
  if (typeof chunk.delta === "string") return chunk.delta;
  if (typeof chunk.textDelta === "string") return chunk.textDelta;
  if (typeof chunk.text_delta === "string") return chunk.text_delta;
  if (typeof chunk.delta?.text === "string") return chunk.delta.text;
  if (chunk.type === "text" && typeof chunk.content === "string") return chunk.content;
  return "";
}

export async function generateThreadTopicTitle({ llm, userText, assistantText, provider, model, onLog, allowFallback = true } = {}) {
  const fallback = allowFallback ? fallbackSummarizeTitle(userText, assistantText) : "";
  if (!llm || typeof llm.stream !== "function") return fallback;

  const prompt = [
    "请根据下面这段对话的核心意图，提炼一个简洁的简体中文线程标题（6到16个字）。",
    "要求：",
    "1. 概括「这个线程要完成什么任务/解决什么问题」的中心思想，绝不照抄用户口语第一句，也不要照抄文件路径；",
    "2. 只输出标题本身，不要加引号、书名号、序号、前缀或末尾标点。",
    "",
    `用户首轮需求：\n${(userText || "(无文字，可能仅附图片)").slice(0, 450)}`,
    assistantText ? `\n助手核心回应：\n${assistantText.slice(0, 500)}` : "",
  ].join("\n");

  const picked = await pickTitleModel(llm, provider, model);
  const runOnce = async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);
    try {
      let raw = "";
      const chunkTypes = [];
      let finishReason = null;
      const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const userMsg = {
        id: `title-${nonce}`,
        role: "user",
        content: [{ type: "text", text: prompt }],
        source: { kind: "user" },
        createdAt: Date.now(),
      };
      // 直接走标准 chat 通道（不带 purpose: "session-title"，避免触发 antigravity 的 AUX_DISABLED），
      // 并且每次使用独立一次性 sessionId，避免多轮复用的旧上下文拖慢或卡死。
      const streamOpts = {
        provider: picked.provider,
        model: picked.model,
        sessionId: `dsh-title-${nonce}`,
        reasoningEffort: "low",
        system: "你是线程标题提炼助手。只输出一行6到16字的简体中文核心主题标题，绝不照抄用户原话或文件路径，不加引号、序号、前缀或末尾标点。",
        temperature: 0.3,
        signal: controller.signal,
        messages: [userMsg],
      };
      const stream = llm.stream(streamOpts);
      for await (const chunk of stream) {
        if (chunkTypes.length < 12) {
          chunkTypes.push(typeof chunk === "string" ? "str" : String(chunk?.type || Object.keys(chunk || {}).join(",")));
        }
        if (chunk && typeof chunk === "object" && chunk.type === "finish") {
          finishReason = chunk.reason ?? null;
        }
        const piece = extractChunkText(chunk);
        if (piece) raw += piece;
        if (raw.length > 120) break;
      }
      const cleaned = cleanGeneratedTitle(raw);
      onLog?.("llm title attempt", {
        mode: "chat-direct",
        picked,
        chunkTypes,
        finishReason,
        raw: raw.slice(0, 80),
        cleaned,
      });
      return cleaned;
    } catch (err) {
      onLog?.("llm title attempt threw", {
        mode: "chat-direct",
        picked,
        error: err instanceof Error ? err.message : String(err),
      });
      return "";
    } finally {
      clearTimeout(timeout);
    }
  };

  const title = await runOnce();
  if (title.length >= 3) return title;
  return fallback;
}

const LIVE_ACTION_META = {
  read: { category: "read", label: "读文件" },
  read_file: { category: "read", label: "读文件" },
  read_image: { category: "read", label: "看图片" },
  grep: { category: "search", label: "搜代码" },
  glob: { category: "search", label: "找文件" },
  write: { category: "write", label: "写文件" },
  write_file: { category: "write", label: "写文件" },
  edit: { category: "edit", label: "改代码" },
  edit_file: { category: "edit", label: "改代码" },
  apply_patch: { category: "edit", label: "打补丁" },
  bash: { category: "commands", label: "跑命令" },
  pwsh: { category: "commands", label: "跑命令" },
  exec_command: { category: "commands", label: "跑命令" },
  run_command: { category: "commands", label: "跑命令" },
  write_stdin: { category: "commands", label: "输终端" },
  run_code: { category: "code", label: "跑代码" },
  web_search: { category: "web", label: "搜网页" },
  search_web: { category: "web", label: "搜网页" },
  web_fetch: { category: "web", label: "读网页" },
  subagent: { category: "subagents", label: "派子助手" },
  subagent_fork: { category: "subagents", label: "分叉子助手" },
  todo_write: { category: "plan", label: "更新待办" },
  update_steps: { category: "plan", label: "更新步骤" },
  create_goal: { category: "plan", label: "设定目标" },
  update_goal: { category: "plan", label: "更新目标" },
  get_goal: { category: "plan", label: "查目标" },
  ask_user_question: { category: "questions", label: "请示用户" },
  request_user_input: { category: "questions", label: "等待回复" },
};

const LIVE_DETAIL_KEYS = [
  "title", "description", "objective", "task", "task_name", "name", "question",
  "prompt", "message", "command", "CommandLine", "cmd", "queries", "query",
  "pattern", "url", "uri", "file_path", "Path", "path", "target", "action", "status",
];

const LIVE_PATH_KEYS = ["file_path", "Path", "path", "target"];
const LIVE_MAX_STEPS = 48;
const LIVE_MAX_SESSIONS = 32;

function classifyToolAction(toolName) {
  const raw = String(toolName || "tool").trim();
  if (LIVE_ACTION_META[raw]) return LIVE_ACTION_META[raw];
  if (raw.startsWith("terminal_")) return { category: "commands", label: "终端操作" };
  if (raw.startsWith("subagent_")) return { category: "subagents", label: "子助手" };
  if (raw.endsWith("_inspect")) return { category: "search", label: "检索分析" };
  return { category: "tools", label: raw.length > 14 ? `${raw.slice(0, 14)}…` : raw };
}

function parseJsonObject(raw) {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) return raw;
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function compactOneLine(value, maxLen = 140) {
  let s = "";
  if (typeof value === "string") s = value;
  else if (Array.isArray(value) && value.every((x) => typeof x === "string")) s = value.join(", ");
  s = s.replace(/\s+/g, " ").trim();
  if (s.length > maxLen) return `${s.slice(0, maxLen - 1).trimEnd()}…`;
  return s;
}

function extractToolDetailAndPath(toolName, argsObj) {
  if (!argsObj) return { detail: String(toolName || ""), filePath: "" };
  let detail = "";
  for (const key of LIVE_DETAIL_KEYS) {
    if (!(key in argsObj)) continue;
    const candidate = compactOneLine(argsObj[key], 140);
    if (candidate) {
      detail = candidate;
      break;
    }
  }
  let filePath = "";
  for (const key of LIVE_PATH_KEYS) {
    if (typeof argsObj[key] !== "string") continue;
    const normalized = normalizeLocalPath(argsObj[key]);
    if (normalized) {
      filePath = normalized;
      break;
    }
  }
  return { detail: detail || String(toolName || ""), filePath };
}

function extractResultCallId(data) {
  if (!data || typeof data !== "object") return "";
  const msg = data.message && typeof data.message === "object" ? data.message : null;
  for (const candidate of [data.callId, msg?.source?.callId, msg?.toolCallId, data.toolCallId]) {
    if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
  }
  return "";
}

function isResultError(data) {
  if (!data || typeof data !== "object") return false;
  if (data.isError === true || data.error === true) return true;
  if (typeof data.error === "string" && data.error.trim()) return true;
  const msg = data.message && typeof data.message === "object" ? data.message : null;
  if (msg?.isError === true) return true;
  if (typeof data.exitCode === "number" && data.exitCode !== 0) return true;
  return false;
}

function normalizeTodoStatus(raw) {
  const s = String(raw || "pending").toLowerCase().trim();
  if (s === "completed" || s === "done" || s === "finished") return "done";
  if (s === "in_progress" || s === "running" || s === "active") return "in_progress";
  if (s === "failed" || s === "error") return "failed";
  if (s === "skipped" || s === "cancelled" || s === "canceled") return "skipped";
  return "pending";
}

function extractTodosFromArgs(argsObj) {
  if (!argsObj) return null;
  const rawList = Array.isArray(argsObj.todos)
    ? argsObj.todos
    : Array.isArray(argsObj.steps)
      ? argsObj.steps
      : Array.isArray(argsObj.items)
        ? argsObj.items
        : null;
  if (!rawList) return null;
  const out = [];
  for (const item of rawList) {
    if (!item || typeof item !== "object") continue;
    const title = compactOneLine(item.content ?? item.title ?? item.label ?? item.activeForm ?? item.task ?? "", 100);
    if (!title) continue;
    out.push({ title, status: normalizeTodoStatus(item.status) });
  }
  return out;
}

/**
 * Fold a DSH session's event log into a structured live-monitor snapshot.
 * Pure & deterministic — shared by cold-start replay and unit tests.
 */
export function buildLiveSessionSnapshot(sessionId, events = [], meta = {}) {
  const sid = String(sessionId || "").trim();
  const list = Array.isArray(events) ? events : [];
  const slice = list.length > 400 ? list.slice(-400) : list;

  const stepMap = new Map();
  const steps = [];
  const editedFiles = new Set();
  let status = "idle";
  let turnCount = 0;
  let turnStartedAt = 0;
  let lastEventAt = 0;
  let todos = [];
  let goal = null;
  let latestText = "";

  for (const ev of slice) {
    if (!ev || typeof ev !== "object") continue;
    const type = String(ev.type || "");
    const data = ev.data && typeof ev.data === "object" ? ev.data : {};
    const ts = typeof ev.time === "number" && Number.isFinite(ev.time) ? ev.time : Date.now();
    if (ts > lastEventAt) lastEventAt = ts;

    if (type === "turn/start") {
      turnCount += 1;
      turnStartedAt = ts;
      status = "running";
      continue;
    }

    if (type === "turn/end") {
      const reasonKind = data.reason?.kind ?? ev.reason?.kind ?? "";
      status = reasonKind === "error" ? "error" : "idle";
      continue;
    }

    if (type === "user/message") {
      if (!turnStartedAt) turnStartedAt = ts;
      continue;
    }

    if (type === "assistant/message") {
      const msg = data.message && typeof data.message === "object" ? data.message : data;
      const content = Array.isArray(msg?.content) ? msg.content : [];
      for (const block of content) {
        if (!block || typeof block !== "object") continue;
        if (block.type === "text" && typeof block.text === "string" && block.text.trim()) {
          latestText = compactOneLine(block.text, 160);
        }
      }
      continue;
    }

    if (type === "tool/call") {
      const callId = typeof data.callId === "string" && data.callId ? data.callId : `seq-${ev.seq ?? steps.length}`;
      const toolName = typeof data.name === "string" ? data.name : "tool";
      const argsObj = parseJsonObject(data.arguments ?? data.args);
      const action = classifyToolAction(toolName);
      const { detail, filePath } = extractToolDetailAndPath(toolName, argsObj);

      if (toolName === "todo_write" || toolName === "update_steps") {
        const parsedTodos = extractTodosFromArgs(argsObj);
        if (parsedTodos) todos = parsedTodos;
      } else if (toolName === "create_goal" || toolName === "update_goal") {
        const title = compactOneLine(argsObj?.objective ?? argsObj?.title ?? argsObj?.goal ?? goal?.title ?? "", 120);
        const goalStatus = compactOneLine(argsObj?.action ?? argsObj?.status ?? "active", 24);
        if (title) goal = { title, status: goalStatus };
      }

      if ((action.category === "edit" || action.category === "write") && filePath) {
        editedFiles.add(filePath);
      }

      const record = {
        callId,
        toolName,
        category: action.category,
        actionLabel: action.label,
        detail,
        filePath,
        status: "running",
        startedAt: ts,
        finishedAt: 0,
        durationMs: 0,
      };
      if (!stepMap.has(callId)) {
        stepMap.set(callId, record);
        steps.push(record);
      }
      continue;
    }

    if (type === "tool/result") {
      const callId = extractResultCallId(data);
      const target = callId ? stepMap.get(callId) : null;
      if (target) {
        target.status = isResultError(data) ? "error" : "done";
        target.finishedAt = ts;
        target.durationMs = Math.max(0, ts - target.startedAt);
      }
      continue;
    }
  }

  // If the session is settled (idle/error), no historical call should stay "running".
  if (status !== "running") {
    for (const s of steps) {
      if (s.status === "running") {
        s.status = "done";
      }
    }
  }

  const runningStep = [...steps].reverse().find((s) => s.status === "running") || null;
  const recentSteps = steps.slice(-LIVE_MAX_STEPS).reverse();
  const failedTools = steps.filter((s) => s.status === "error").length;
  const runningTools = steps.filter((s) => s.status === "running").length;

  let phaseLabel = "空闲";
  if (status === "error") phaseLabel = "本轮执行出错";
  else if (runningStep) phaseLabel = `正在${runningStep.actionLabel}`;
  else if (status === "running") phaseLabel = "正在思考…";

  return {
    sessionId: sid,
    title: compactOneLine(meta.title || "", 60) || (sid ? `会话 ${sid.slice(0, 8)}` : "未命名会话"),
    cwd: typeof meta.cwd === "string" ? meta.cwd : "",
    status,
    phaseLabel,
    turnCount,
    turnStartedAt,
    lastEventAt,
    liveText: latestText,
    todos,
    goal,
    steps: recentSteps,
    subagents: Array.isArray(meta.subagents) ? meta.subagents : [],
    stats: {
      totalTools: steps.length,
      runningTools,
      failedTools,
      editedFiles: editedFiles.size,
    },
  };
}

export function createDshLiveMonitor(ctx) {
  const cache = new Map(); // sessionId -> snapshot
  const liveStreamState = new Map(); // sessionId -> { active, kind, text, startedAt }
  const subscribers = new Set(); // Set<{ res, sessionId }>
  let notifyTimer = null;

  const getSessionTitleAndCwd = (sid, sessionObj) => {
    const sess = sessionObj || ctx?.get?.("sessions")?.get?.(sid) || ctx?.sessions?.get?.(sid) || null;
    const title =
      sess?.displayTitle ||
      sess?.title ||
      sess?.header?.title ||
      cache.get(sid)?.title ||
      "";
    const cwd = sess?.header?.cwd || sess?.cwd || cache.get(sid)?.cwd || "";
    return { sess, title, cwd };
  };

  const refreshSession = (sid, sessionObj) => {
    if (!sid) return null;
    const { sess, title, cwd } = getSessionTitleAndCwd(sid, sessionObj);
    const events = typeof sess?.snapshotEvents === "function" ? sess.snapshotEvents() : null;
    let snap = events
      ? buildLiveSessionSnapshot(sid, events, { title, cwd, subagents: cache.get(sid)?.subagents || [] })
      : cache.get(sid) || buildLiveSessionSnapshot(sid, [], { title, cwd });

    const stream = liveStreamState.get(sid);
    if (stream?.active) {
      snap = {
        ...snap,
        status: snap.stats.runningTools > 0 ? "running" : "streaming",
        phaseLabel:
          snap.stats.runningTools > 0
            ? snap.phaseLabel
            : stream.kind === "reasoning"
              ? "正在深度思考…"
              : "正在生成回复…",
        turnStartedAt: snap.turnStartedAt || stream.startedAt,
        lastEventAt: Math.max(snap.lastEventAt, stream.updatedAt || Date.now()),
        liveText: stream.text || snap.liveText,
      };
    }

    if (!cache.has(sid) && cache.size >= LIVE_MAX_SESSIONS) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey) cache.delete(oldestKey);
    }
    cache.set(sid, snap);
    return snap;
  };

  const hydrateSubagents = async (sid) => {
    const subSvc = ctx?.subagents ?? ctx?.get?.("subagents") ?? null;
    if (!sid || !subSvc || typeof subSvc.listDescendants !== "function") return [];
    try {
      const list = await subSvc.listDescendants(sid);
      if (!Array.isArray(list)) return [];
      return list
        .filter((row) => row && row.kind === "child")
        .slice(0, 24)
        .map((row) => ({
          id: String(row.id || ""),
          label: compactOneLine(row.label || `子助手 ${String(row.id || "").slice(0, 8)}`, 60),
          activity: row.activity === "running" ? "running" : "inactive",
          mode: String(row.mode || "one-shot"),
          depth: Number(row.depth || 1),
        }));
    } catch {
      return [];
    }
  };

  const buildPayload = async (requestedSessionId) => {
    const reqSid = String(requestedSessionId || "").trim();
    if (reqSid) refreshSession(reqSid);

    // Also pick up any known live sessions from ctx.sessions if enumerable.
    try {
      const sessionsSvc = ctx?.sessions ?? ctx?.get?.("sessions");
      const all = typeof sessionsSvc?.list === "function" ? sessionsSvc.list() : null;
      if (Array.isArray(all)) {
        for (const s of all.slice(0, 20)) {
          const sid = String(s?.id || s?.sessionId || "");
          if (sid && !cache.has(sid)) refreshSession(sid, s);
        }
      }
    } catch {}

    const sessionsSummary = [...cache.values()]
      .sort((a, b) => {
        const aLive = a.status === "running" || a.status === "streaming" ? 1 : 0;
        const bLive = b.status === "running" || b.status === "streaming" ? 1 : 0;
        if (aLive !== bLive) return bLive - aLive;
        return (b.lastEventAt || 0) - (a.lastEventAt || 0);
      })
      .map((s) => ({
        sessionId: s.sessionId,
        title: s.title,
        status: s.status,
        phaseLabel: s.phaseLabel,
        lastEventAt: s.lastEventAt,
        totalTools: s.stats.totalTools,
        runningTools: s.stats.runningTools,
      }));

    const activeSid = reqSid || sessionsSummary[0]?.sessionId || "";
    let current = activeSid ? refreshSession(activeSid) : null;
    if (current && activeSid) {
      const subs = await hydrateSubagents(activeSid);
      current = { ...current, subagents: subs };
      cache.set(activeSid, current);
    }

    return {
      ok: true,
      serverTime: Date.now(),
      activeSessionId: activeSid,
      sessions: sessionsSummary,
      current,
    };
  };

  const broadcastNow = () => {
    notifyTimer = null;
    if (subscribers.size === 0) return;
    for (const sub of [...subscribers]) {
      void buildPayload(sub.sessionId)
        .then((payload) => {
          try {
            sub.res.write(`event: snapshot\ndata: ${JSON.stringify(payload)}\n\n`);
          } catch {
            subscribers.delete(sub);
          }
        })
        .catch(() => {});
    }
  };

  const scheduleBroadcast = () => {
    if (subscribers.size === 0 || notifyTimer) return;
    notifyTimer = setTimeout(broadcastNow, 180);
  };

  const disposers = [];
  if (typeof ctx?.on === "function") {
    const offSession = ctx.on("session/event", (sessionOrId, event) => {
      const sid =
        typeof sessionOrId === "string"
          ? sessionOrId
          : String(sessionOrId?.id || sessionOrId?.sessionId || "");
      if (!sid) return;
      if (event?.type === "turn/end") {
        liveStreamState.delete(sid);
      }
      refreshSession(sid, typeof sessionOrId === "object" ? sessionOrId : null);
      scheduleBroadcast();
    });
    if (typeof offSession === "function") disposers.push(offSession);

    const offStream = ctx.on("agent/assistant-stream", (payload) => {
      const sid = String(payload?.agent?.session?.id || "");
      const frame = payload?.frame;
      if (!sid || !frame || typeof frame !== "object") return;
      if (frame.type === "start") {
        liveStreamState.set(sid, {
          active: true,
          kind: "text",
          text: "",
          startedAt: Date.now(),
          updatedAt: Date.now(),
        });
        refreshSession(sid);
        scheduleBroadcast();
        return;
      }
      if (frame.type === "end") {
        liveStreamState.delete(sid);
        refreshSession(sid);
        scheduleBroadcast();
        return;
      }
      if (frame.type === "chunk" && frame.chunk && typeof frame.chunk === "object") {
        const prev = liveStreamState.get(sid) || {
          active: true,
          kind: "text",
          text: "",
          startedAt: Date.now(),
          updatedAt: Date.now(),
        };
        const cType = String(frame.chunk.type || "");
        const delta =
          typeof frame.chunk.delta === "string"
            ? frame.chunk.delta
            : typeof frame.chunk.text === "string"
              ? frame.chunk.text
              : "";
        if (cType.includes("reasoning")) prev.kind = "reasoning";
        else if (cType.includes("text")) prev.kind = "text";
        if (delta) {
          const combined = (prev.text + delta).slice(-260);
          prev.text = combined.replace(/\s+/g, " ").trim().slice(-150);
        }
        prev.updatedAt = Date.now();
        liveStreamState.set(sid, prev);
        refreshSession(sid);
        scheduleBroadcast();
      }
    });
    if (typeof offStream === "function") disposers.push(offStream);
  }

  const handleSnapshotRequest = async (req, res) => {
    if ((req.method || "GET").toUpperCase() !== "GET") {
      res.writeHead(405, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: false, error: "仅支持 GET 请求" }));
      return;
    }
    if (!isAllowedOrigin(req)) {
      res.writeHead(403, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: false, error: "拒绝跨站访问" }));
      return;
    }
    let sessionId = "";
    try {
      sessionId = new URL(req.url || "/", "http://127.0.0.1").searchParams.get("sessionId") || "";
    } catch {}
    const payload = await buildPayload(sessionId);
    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(payload));
  };

  const handleStreamRequest = async (req, res) => {
    if ((req.method || "GET").toUpperCase() !== "GET") {
      res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Method Not Allowed");
      return;
    }
    if (!isAllowedOrigin(req)) {
      res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Forbidden");
      return;
    }
    let sessionId = "";
    try {
      sessionId = new URL(req.url || "/", "http://127.0.0.1").searchParams.get("sessionId") || "";
    } catch {}

    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });

    const sub = { res, sessionId };
    subscribers.add(sub);

    const heartbeat = setInterval(() => {
      try {
        res.write(`: ping ${Date.now()}\n\n`);
      } catch {
        cleanup();
      }
    }, 15_000);

    const cleanup = () => {
      clearInterval(heartbeat);
      subscribers.delete(sub);
    };
    req.on?.("close", cleanup);
    res.on?.("close", cleanup);

    try {
      const initial = await buildPayload(sessionId);
      res.write(`event: snapshot\ndata: ${JSON.stringify(initial)}\n\n`);
    } catch {}
  };

  const dispose = () => {
    if (notifyTimer) clearTimeout(notifyTimer);
    for (const d of disposers) {
      try {
        d();
      } catch {}
    }
    for (const sub of subscribers) {
      try {
        sub.res.end();
      } catch {}
    }
    subscribers.clear();
  };

  return { handleSnapshotRequest, handleStreamRequest, dispose };
}

function mountFinderRoutes(scope, webServer, liveMonitor) {
  if (!webServer || typeof webServer.register !== "function") return false;
  if (globalThis.__DSH_FINDER_ROUTES_MOUNTED__) return true;
  globalThis.__DSH_FINDER_ROUTES_MOUNTED__ = true;
  const routes = [
    { kind: "exact", path: "/plugins/finder-reveal/open", handler: (req, res) => void handleOpenRequest(req, res) },
    { kind: "exact", path: "/plugins/finder-reveal/view", handler: (req, res) => handleViewRequest(req, res) },
    { kind: "exact", path: "/plugins/finder-reveal/zip", handler: (req, res) => void handleZipRequest(req, res) },
    ...(liveMonitor
      ? [
          { kind: "exact", path: "/plugins/finder-reveal/live", handler: (req, res) => void liveMonitor.handleSnapshotRequest(req, res) },
          { kind: "exact", path: "/plugins/finder-reveal/live/stream", handler: (req, res) => void liveMonitor.handleStreamRequest(req, res) },
        ]
      : []),
  ];
  const registerAll = () => {
    const disposers = routes.map((route) => webServer.register(route));
    return () => {
      globalThis.__DSH_FINDER_ROUTES_MOUNTED__ = false;
      for (const d of disposers) {
        try {
          if (typeof d === "function") d();
          else d?.dispose?.();
        } catch {}
      }
    };
  };
  if (typeof scope?.effect === "function") {
    scope.effect(registerAll);
  } else {
    registerAll();
  }
  writePluginLog("webServer exact routes registered", { paths: routes.map((r) => r.path) });
  return true;
}

export async function forwardCompactCommand(commandsSvc, invocation) {
  const rawInput = String(invocation?.rawInput ?? invocation?.input ?? "").trim();
  const candidates = ["acompact", "acp"];

  const findCommand = (cmdName) => {
    try {
      const direct = commandsSvc?.get?.(cmdName);
      if (direct && typeof direct.handler === "function") return direct;
    } catch {}
    try {
      const list = typeof commandsSvc?.list === "function" ? commandsSvc.list() : [];
      if (Array.isArray(list)) {
        const hit = list.find((c) => c && c.name === cmdName && typeof c.handler === "function");
        if (hit) return hit;
      }
    } catch {}
    return null;
  };

  for (const targetName of candidates) {
    const cmd = findCommand(targetName);
    if (cmd) {
      return await cmd.handler({
        ...invocation,
        name: targetName,
        rawInput,
        input: rawInput,
      });
    }
  }

  if (typeof commandsSvc?.execute === "function") {
    for (const targetName of candidates) {
      const line = rawInput ? `/${targetName} ${rawInput}` : `/${targetName}`;
      try {
        const res = await commandsSvc.execute({
          ...invocation,
          name: targetName,
          line,
          rawInput,
        });
        if (res && res.kind !== "error") return res;
      } catch {}
    }
  }

  return {
    kind: "error",
    text: "当前会话未检测到可用的压缩引擎（/acompact 或 /acp），请确认 dsh-agy-link 或 billion-context 已启用。",
  };
}

export function apply(ctx, config = {}) {
  if (config?.enabled === false) return;
  writePluginLog("apply started", {
    hasWebServer: Boolean(ctx?.webServer || ctx?.get?.("webServer")),
    hasSessionTitle: Boolean(ctx?.sessionTitle || ctx?.get?.("sessionTitle")),
    hasCommands: Boolean(ctx?.commands || ctx?.get?.("commands")),
  });

  const liveMonitor = createDshLiveMonitor(ctx);
  if (typeof ctx?.effect === "function") {
    ctx.effect(() => () => liveMonitor.dispose());
  }

  let routesMounted = false;
  const directWs = ctx?.webServer ?? ctx?.get?.("webServer");
  if (directWs) {
    routesMounted = mountFinderRoutes(ctx, directWs, liveMonitor);
  }
  if (!routesMounted && typeof ctx?.inject === "function") {
    ctx.inject(["webServer"], (sub) => {
      if (routesMounted) return;
      const ws = sub?.webServer ?? sub?.get?.("webServer");
      if (ws) routesMounted = mountFinderRoutes(sub, ws, liveMonitor);
    });
  }

  // Auto-summarize thread topic title (Codex / Claude Code style) on turn 1 (and refine on turn 2 if turn 1 was a greeting).
  if (config?.autoTitle !== false && typeof ctx.on === "function") {
    const sessionState = new Map();
    const offEvent = ctx.on("session/event", (sessionOrId, event) => {
      if (!sessionOrId || !event || event.type !== "turn/end") return;
      if (event.reason?.kind === "error" || event.data?.reason?.kind === "error") return;
      const session =
        typeof sessionOrId === "string"
          ? ctx.get?.("sessions")?.get?.(sessionOrId) ?? null
          : sessionOrId;
      if (!session) return;
      const sid = String(session.id || session.sessionId || (typeof sessionOrId === "string" ? sessionOrId : ""));
      if (!sid) return;

      const titles = ctx.get?.("sessionTitle");
      if (!titles || typeof titles.rename !== "function") return;

      const st = sessionState.get(sid) || { titledAtTurn: 0, inFlight: false };
      if (st.inFlight) return;

      const snippet = extractSessionDialogSnippet(session);
      if (!snippet.userText && !snippet.assistantText) return;
      const turn = Math.max(1, snippet.turnCount);

      const shouldRun =
        (st.titledAtTurn === 0 && turn >= 1) ||
        (st.titledAtTurn === 1 && snippet.firstUserIsGreeting && turn >= 2);
      if (!shouldRun) return;

      st.inFlight = true;
      sessionState.set(sid, st);
      const llm = ctx.get?.("llm") ?? ctx.llm ?? null;
      void generateThreadTopicTitle({
        llm,
        userText: snippet.userText,
        assistantText: snippet.assistantText,
        provider: config?.titleProvider,
        model: config?.titleModel,
      })
        .then((topic) => {
          if (topic && topic.length >= 3) {
            try {
              titles.rename(session, topic);
              st.titledAtTurn = turn;
            } catch {}
          }
        })
        .finally(() => {
          st.inFlight = false;
          sessionState.set(sid, st);
        });
    });
    if (typeof offEvent === "function" && typeof ctx.effect === "function") {
      ctx.effect(() => offEvent);
    }
  }

  // Register /title command (works on both Desktop and DSH Go mobile).
  const commandsSvc = ctx.commands ?? ctx.get?.("commands") ?? null;
  if (commandsSvc && typeof commandsSvc.register === "function") {
    try {
      const disposeCmd = commandsSvc.register({
        name: "title",
        description: "自动提炼本会话中心思想作为标题（或 /title 自定义标题）",
        input: { hint: "[留空自动提炼 | 自定义标题]" },
        handler: async (invocation) => {
          const session =
            invocation?.session ??
            invocation?.agent?.session ??
            (invocation?.sessionId ? ctx.get?.("sessions")?.get?.(invocation.sessionId) : null);
          const titles = ctx.get?.("sessionTitle");
          if (!session || !titles || typeof titles.rename !== "function") {
            return "当前环境暂不支持修改会话标题。";
          }
          const custom = cleanGeneratedTitle(String(invocation?.rawInput ?? invocation?.input ?? ""));
          if (custom.length >= 2) {
            titles.rename(session, custom);
            return `已将本会话标题修改为：**${custom}**`;
          }
          const snippet = extractSessionDialogSnippet(session);
          const llm = ctx.get?.("llm") ?? ctx.llm ?? null;
          const topic = await generateThreadTopicTitle({
            llm,
            userText: snippet.userText,
            assistantText: snippet.assistantText,
            provider: config?.titleProvider,
            model: config?.titleModel,
          });
          if (!topic) return "暂未提取到足够的对话内容，无法生成标题。";
          titles.rename(session, topic);
          return `已根据本线程中心思想更新标题为：**${topic}**`;
        },
      });
      if (typeof ctx.effect === "function") {
        ctx.effect(() => () => {
          if (typeof disposeCmd === "function") disposeCmd();
          else disposeCmd?.dispose?.();
        });
      }
    } catch {}

    // /compact 桥接已统一由 dsh-go-effort 维护，避免两插件重复抢注同一命令名。
  }
}

export default { name, inject, apply };
