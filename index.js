import { execFile } from "node:child_process";
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, extname, isAbsolute, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const name = "dsh-finder-reveal";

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

export function apply(ctx, config = {}) {
  if (config?.enabled === false) return;
  ctx.inject(["webServer"], (sub) => {
    const webServer = sub.get("webServer");
    if (!webServer || typeof webServer.register !== "function") return;
    const d1 = webServer.register({
      kind: "exact",
      path: "/plugins/finder-reveal/open",
      handler: (req, res) => {
        void handleOpenRequest(req, res);
      },
    });
    const d2 = webServer.register({
      kind: "exact",
      path: "/plugins/finder-reveal/view",
      handler: (req, res) => {
        handleViewRequest(req, res);
      },
    });
    const d3 = webServer.register({
      kind: "exact",
      path: "/plugins/finder-reveal/zip",
      handler: (req, res) => {
        void handleZipRequest(req, res);
      },
    });
    return () => {
      if (typeof d1 === "function") d1();
      if (typeof d2 === "function") d2();
      if (typeof d3 === "function") d3();
    };
  });
}
