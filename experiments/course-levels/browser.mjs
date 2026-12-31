// SPDX-License-Identifier: Apache-2.0
// A small driver for headless Chrome over its debugging protocol. Used by test_page.mjs only.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".jpg": "image/jpeg" };
const KEYS = { Tab: 9, Enter: 13, Escape: 27, PageUp: 33, PageDown: 34, End: 35, Home: 36, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };

export async function serve(folder) {
  const root = fileURLToPath(folder);
  const server = createServer(async (request, reply) => {
    const path = normalize(new URL(request.url, "http://localhost").pathname);
    if (path === "/favicon.ico") return reply.writeHead(204).end();
    try {
      const body = await readFile(join(root, path));
      reply.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream" }).end(body);
    } catch {
      reply.writeHead(404).end();
    }
  });
  await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}

function findChrome() {
  const known = [process.env.CHROME, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome",
    "/usr/bin/chromium", "/usr/bin/chromium-browser", "C:/Program Files/Google/Chrome/Application/chrome.exe"];
  const path = known.find((p) => p && existsSync(p));
  if (!path) throw new Error("Chrome not found. Set CHROME to its path.");
  return path;
}

export async function launch() {
  const profile = await mkdtemp(join(tmpdir(), "course-levels-"));
  const chrome = spawn(findChrome(), ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`,
    "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
  const portFile = join(profile, "DevToolsActivePort");
  for (let i = 0; !existsSync(portFile); i++) {
    if (i > 200) throw new Error("Chrome did not start");
    await wait(100);
  }
  const [port, path] = (await readFile(portFile, "utf8")).trim().split("\n");
  const socket = new WebSocket(`ws://127.0.0.1:${port}${path}`);
  await new Promise((open, fail) => { socket.onopen = open; socket.onerror = fail; });

  let last = 0;
  const pending = new Map(), listeners = new Map();
  socket.onmessage = ({ data }) => {
    const { id, result, error, method, params, sessionId } = JSON.parse(data);
    if (id) {
      const { done, fail } = pending.get(id);
      pending.delete(id);
      return error ? fail(new Error(error.message)) : done(result);
    }
    listeners.get(sessionId)?.(method, params);
  };
  const send = (method, params = {}, sessionId) => new Promise((done, fail) => {
    pending.set(++last, { done, fail });
    socket.send(JSON.stringify({ id: last, method, params, sessionId }));
  });

  async function page({ width, height, touch = false, calm = false, scripts = true, block = [] }) {
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const call = (method, params) => send(method, params, sessionId);
    const errors = [];
    let loaded = () => {};
    listeners.set(sessionId, (method, params) => {
      if (method === "Page.loadEventFired") loaded();
      if (method === "Runtime.exceptionThrown") errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
      if (method === "Log.entryAdded" && params.entry.level === "error") errors.push(params.entry.text);
    });
    for (const domain of ["Page", "Runtime", "Log", "Network"]) await call(domain + ".enable");
    await call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: touch });
    await call("Emulation.setTouchEmulationEnabled", { enabled: touch });
    await call("Emulation.setScriptExecutionDisabled", { value: !scripts });
    await call("Network.setBlockedURLs", { urls: block });
    await call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: calm ? "reduce" : "no-preference" }] });
    const mouse = (type, at, buttons) => call("Input.dispatchMouseEvent",
      { type, ...at, button: type === "mouseMoved" && !buttons ? "none" : "left", buttons, clickCount: 1 });
    const finger = (type, at) => call("Input.dispatchTouchEvent", { type, touchPoints: at ? [at] : [] });
    const path = (a, b, steps = 12) => Array.from({ length: steps }, (_, i) =>
      ({ x: a.x + (b.x - a.x) * (i + 1) / steps, y: a.y + (b.y - a.y) * (i + 1) / steps }));

    const self = {
      errors, wait,
      async open(url) {
        const ready = new Promise((done) => { loaded = done; });
        await call("Page.navigate", { url });
        await ready;
        if (scripts) await self.evaluate("document.fonts.ready.then(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))");
      },
      async evaluate(expression) {
        const { result, exceptionDetails } = await call("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
        if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
        return result.value;
      },
      async key(key) {
        const code = { key, code: key, windowsVirtualKeyCode: KEYS[key], ...(key === "Enter" && { text: "\r" }) };
        await call("Input.dispatchKeyEvent", { type: key === "Enter" ? "keyDown" : "rawKeyDown", ...code });
        await call("Input.dispatchKeyEvent", { type: "keyUp", ...code });
      },
      async click(selector) {
        const at = await self.evaluate(`(() => { const b = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`);
        await mouse("mouseMoved", at, 0);
        await mouse("mousePressed", at, 1);
        await mouse("mouseReleased", at, 0);
      },
      async drag(from, to) {
        const [a, b] = [from, to].map(({ x, y }) => ({ x, y }));
        await mouse("mouseMoved", a, 0);
        await mouse("mousePressed", a, 1);
        for (const at of path(a, b)) await mouse("mouseMoved", at, 1);
        await mouse("mouseReleased", b, 0);
      },
      resize: (width, height) => call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: touch }),
      async tap({ x, y }) {
        await finger("touchStart", { x, y });
        await finger("touchEnd");
      },
      async swipe(from, to) {
        await finger("touchStart", { x: from.x, y: from.y });
        for (const at of path(from, to)) {
          await finger("touchMove", at);
          await wait(16);
        }
        await finger("touchEnd");
      },
      async accessibility() {
        const { nodes } = await call("Accessibility.getFullAXTree");
        return nodes.filter((n) => !n.ignored).map((n) => ({ role: n.role?.value, name: n.name?.value,
          level: n.properties?.find((p) => p.name === "level")?.value.value }));
      },
      async screenshot() {
        const { data } = await call("Page.captureScreenshot", { format: "png" });
        return Buffer.from(data, "base64");
      },
      close: () => send("Target.closeTarget", { targetId }),
    };
    return self;
  }

  const { product } = await send("Browser.getVersion");
  return {
    page, version: product,
    async close() {
      const gone = new Promise((done) => chrome.once("exit", done));
      await send("Browser.close");
      await gone;
      await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
  };
}
