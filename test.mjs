import assert from "node:assert/strict";
import { homedir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { Readable } from "node:stream";
import {
  buildLiveSessionSnapshot,
  cleanGeneratedTitle,
  extractSessionDialogSnippet,
  fallbackSummarizeTitle,
  forwardCompactCommand,
  generateThreadTopicTitle,
  handleOpenRequest,
  handleViewRequest,
  handleZipRequest,
  normalizeLocalPath,
  resolveExistingTarget,
} from "./index.js";

test("normalizeLocalPath handles file:// URLs, encodings, tilde, and line suffixes", () => {
  assert.equal(
    normalizeLocalPath("file:///Users/demo/Documents/dsh%E8%B0%83%E4%BC%98/notes.md#L10-L20"),
    "/Users/demo/Documents/dsh调优/notes.md",
  );
  assert.equal(normalizeLocalPath("~/Documents/demo.txt:42:8"), join(homedir(), "Documents/demo.txt"));
  assert.equal(normalizeLocalPath("`/Users/demo/a.png`"), "/Users/demo/a.png");
  assert.equal(normalizeLocalPath("relative/path.txt"), "");
});

test("resolveExistingTarget falls back to parent directory for reveal", () => {
  const existing = new Set(["/Users/demo/Documents"]);
  const res = resolveExistingTarget("/Users/demo/Documents/missing.pdf", {
    reveal: true,
    exists: (p) => existing.has(p),
  });
  assert.equal(res.ok, true);
  assert.equal(res.path, "/Users/demo/Documents");
  assert.equal(res.fallbackParent, true);
});

test("handleOpenRequest enforces POST, origin check, and invokes opener", async () => {
  let called = null;
  const mockRes = () => {
    let status = 0;
    let body = "";
    return {
      writeHead(code) {
        status = code;
      },
      end(chunk) {
        body = String(chunk || "");
      },
      get status() {
        return status;
      },
      get json() {
        return JSON.parse(body);
      },
    };
  };

  const r1 = mockRes();
  await handleOpenRequest({ method: "GET", url: "/plugins/finder-reveal/open?path=/tmp/a", headers: {} }, r1);
  assert.equal(r1.status, 405);

  const r2 = mockRes();
  await handleOpenRequest(
    {
      method: "POST",
      url: "/plugins/finder-reveal/open?path=%2FUsers%2Fdemo%2Fdemo.apk&reveal=1",
      headers: { origin: "http://127.0.0.1:3000" },
    },
    r2,
    {
      exists: () => true,
      runOpener: async (target, reveal) => {
        called = { target, reveal };
        return { ok: true };
      },
    },
  );
  assert.equal(r2.status, 200);
  assert.deepEqual(called, { target: "/Users/demo/demo.apk", reveal: true });
});

test("handleViewRequest only serves existing HTML files", () => {
  const mockRes = () => {
    let status = 0;
    let body = "";
    let headers = {};
    return {
      writeHead(code, h) {
        status = code;
        headers = h || {};
      },
      end(chunk) {
        body = String(chunk || "");
      },
      get status() {
        return status;
      },
      get headers() {
        return headers;
      },
      get body() {
        return body;
      },
    };
  };

  const r1 = mockRes();
  handleViewRequest({ method: "GET", url: "/plugins/finder-reveal/view?path=/Users/demo/secret.txt", headers: {} }, r1, {
    exists: () => true,
  });
  assert.equal(r1.status, 403);

  const r2 = mockRes();
  handleViewRequest({ method: "GET", url: "/plugins/finder-reveal/view?path=/Users/demo/demo.html", headers: {} }, r2, {
    exists: () => true,
    stat: () => ({ isFile: () => true, size: 24 }),
    readFile: () => Buffer.from("<h1>Hello HTML</h1>"),
  });
  assert.equal(r2.status, 200);
  assert.match(r2.headers["Content-Type"], /text\/html/);
  assert.equal(r2.body, "<h1>Hello HTML</h1>");

  let pipedRange = null;
  const r3 = {
    status: 0,
    headers: {},
    writeHead(code, h) {
      this.status = code;
      this.headers = h || {};
    },
    end() {},
    on() {},
    once() {},
    emit() {},
    write() {},
  };
  handleViewRequest(
    { method: "GET", url: "/plugins/finder-reveal/view?path=/Users/demo/clip.mp4", headers: { range: "bytes=0-99" } },
    r3,
    {
      exists: () => true,
      stat: () => ({ isFile: () => true, size: 1000 }),
      createStream: (_p, opts) => {
        pipedRange = opts;
        return { pipe() {} };
      },
    },
  );
  assert.equal(r3.status, 206);
  assert.equal(r3.headers["Content-Range"], "bytes 0-99/1000");
  assert.deepEqual(pipedRange, { start: 0, end: 99 });
});

test("handleZipRequest creates zip and reveals it in Finder", async () => {
  let zippedArgs = null;
  let revealedArgs = null;
  const res = {
    status: 0,
    body: "",
    writeHead(code) {
      this.status = code;
    },
    end(chunk) {
      this.body = String(chunk || "");
    },
  };
  await handleZipRequest(
    { method: "POST", url: "/plugins/finder-reveal/zip?path=/Users/demo/report.md", headers: {} },
    res,
    {
      exists: () => true,
      runZip: async (src, dst) => {
        zippedArgs = { src, dst };
        return { ok: true };
      },
      runOpener: async (target, reveal) => {
        revealedArgs = { target, reveal };
        return { ok: true };
      },
    },
  );
  assert.equal(res.status, 200);
  assert.deepEqual(zippedArgs, { src: "/Users/demo/report.md", dst: "/Users/demo/report.md.zip" });
  assert.deepEqual(revealedArgs, { target: "/Users/demo/report.md.zip", reveal: true });
});

test("cleanGeneratedTitle and fallbackSummarizeTitle distill core topic without filler", () => {
  assert.equal(cleanGeneratedTitle("标题：「DSH 表格零横滑改造」。"), "DSH 表格零横滑改造");
  assert.equal(
    fallbackSummarizeTitle("麻烦帮我把表格排版改成手机端不要左右滑动", ""),
    "表格排版改成手机端不要左右滑动",
  );
  assert.equal(
    fallbackSummarizeTitle("看看这个", "### 修复多选卡片误判单选问题\n已经定位到根因。"),
    "修复多选卡片误判单选问题",
  );
});

test("generateThreadTopicTitle uses lightweight LLM stream and falls back safely", async () => {
  const llm = {
    async *stream(opts) {
      assert.equal(opts.purpose, undefined);
      assert.equal(opts.reasoningEffort, "low");
      assert.match(opts.sessionId, /^dsh-title-/);
      yield { type: "reasoning-delta", text: "思考过程不应混入标题" };
      yield { delta: "“DSH 双端自动起标题”" };
    },
  };
  const t1 = await generateThreadTopicTitle({
    llm,
    userText: "帮我加一个像 Codex 一样总结线程中心思想的标题功能",
    assistantText: "已规划双端同步自动起标题方案",
  });
  assert.equal(t1, "DSH 双端自动起标题");

  const brokenLlm = {
    async *stream() {
      throw new Error("quota exceeded");
    },
  };
  const t2 = await generateThreadTopicTitle({
    llm: brokenLlm,
    userText: "看看这个",
    assistantText: "### 修复输入框遮挡定位\n已改用原生插槽",
  });
  assert.equal(t2, "修复输入框遮挡定位");
});

test("extractSessionDialogSnippet parses DSH 0.2 snapshotEvents() and filters system messages", () => {
  const snippet = extractSessionDialogSnippet({
    snapshotEvents: () => [
      { type: "user/message", data: { source: { kind: "system" }, content: [{ type: "text", text: "System prompt" }] } },
      { type: "user/message", data: { source: { kind: "user" }, content: [{ type: "text", text: "你好" }] } },
      { type: "assistant/message", data: { content: [{ type: "text", text: "你好，有什么可以帮到你？" }] } },
      { type: "turn/end" },
    ],
  });
  assert.equal(snippet.turnCount, 1);
  assert.equal(snippet.firstUserIsGreeting, true);
  assert.equal(snippet.userText, "你好");
  assert.equal(snippet.assistantText, "你好，有什么可以帮到你？");
});

test("forwardCompactCommand bridges /compact to /acompact or /acp", async () => {
  let calledWith = null;
  const mockSvc = {
    get(name) {
      if (name === "acompact") {
        return {
          name: "acompact",
          handler: async (inv) => {
            calledWith = inv;
            return { kind: "success", text: "compacted via acompact" };
          },
        };
      }
      return null;
    },
  };
  const res = await forwardCompactCommand(mockSvc, { rawInput: "保留配置", sessionId: "s1" });
  assert.equal(res.kind, "success");
  assert.equal(calledWith.name, "acompact");
  assert.equal(calledWith.rawInput, "保留配置");
});

test("buildLiveSessionSnapshot folds DSH events into live timeline, todos, goal, and file stats", () => {
  const base = 1_700_000_000_000;
  const events = [
    { type: "turn/start", seq: 1, time: base, data: {} },
    {
      type: "tool/call",
      seq: 2,
      time: base + 100,
      data: {
        callId: "c1",
        name: "create_goal",
        arguments: JSON.stringify({ objective: "重构 DSH 原生实时进度面板" }),
      },
    },
    { type: "tool/result", seq: 3, time: base + 180, data: { callId: "c1" } },
    {
      type: "tool/call",
      seq: 4,
      time: base + 200,
      data: {
        callId: "c2",
        name: "todo_write",
        arguments: JSON.stringify({
          todos: [
            { content: "后端事件流聚合", status: "completed" },
            { content: "前端原生主题重写", status: "in_progress" },
          ],
        }),
      },
    },
    { type: "tool/result", seq: 5, time: base + 250, data: { callId: "c2" } },
    {
      type: "tool/call",
      seq: 6,
      time: base + 300,
      data: {
        callId: "c3",
        name: "edit",
        arguments: JSON.stringify({ file_path: "/Users/demo/project/client.js" }),
      },
    },
  ];

  const liveSnap = buildLiveSessionSnapshot("sess-abc", events, { title: "插件重构" });
  assert.equal(liveSnap.status, "running");
  assert.equal(liveSnap.phaseLabel, "正在改代码");
  assert.equal(liveSnap.goal?.title, "重构 DSH 原生实时进度面板");
  assert.equal(liveSnap.todos.length, 2);
  assert.equal(liveSnap.todos[0].status, "done");
  assert.equal(liveSnap.todos[1].status, "in_progress");
  assert.equal(liveSnap.stats.totalTools, 3);
  assert.equal(liveSnap.stats.runningTools, 1);
  assert.equal(liveSnap.stats.editedFiles, 1);
  assert.equal(liveSnap.steps[0].callId, "c3");
  assert.equal(liveSnap.steps[0].filePath, "/Users/demo/project/client.js");
  assert.equal(liveSnap.steps[0].status, "running");

  const settledSnap = buildLiveSessionSnapshot(
    "sess-abc",
    [
      ...events,
      { type: "tool/result", seq: 7, time: base + 900, data: { callId: "c3", isError: true } },
      { type: "turn/end", seq: 8, time: base + 1000, data: { reason: { kind: "completed" } } },
    ],
    { title: "插件重构" },
  );
  assert.equal(settledSnap.status, "idle");
  assert.equal(settledSnap.stats.runningTools, 0);
  assert.equal(settledSnap.stats.failedTools, 1);
  assert.equal(settledSnap.steps[0].status, "error");
  assert.equal(settledSnap.steps[0].durationMs, 600);
});
