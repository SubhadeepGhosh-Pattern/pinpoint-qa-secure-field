/**
 * Local verification for the secure-entry page.
 * Run from repo root after `npx --yes playwright@1.49.0 install chromium`
 * is unnecessary when Chrome is already installed (channel: "chrome").
 */
import http from "node:http";
import { createReadStream, existsSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
};

function serveStatic() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url, "http://127.0.0.1");
      let file = url.pathname === "/" ? "/index.html" : url.pathname;
      const path = join(root, file);
      if (!path.startsWith(root) || !existsSync(path)) {
        res.writeHead(404);
        res.end("not found");
        return;
      }
      res.writeHead(200, { "Content-Type": MIME[extname(path)] || "application/octet-stream" });
      createReadStream(path).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      resolve({ server, port: server.address().port });
    });
  });
}

function startReceiver(port) {
  const bodies = [];
  const server = http.createServer((req, res) => {
    if (req.method !== "POST") {
      res.writeHead(204);
      res.end();
      return;
    }
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      bodies.push(Buffer.concat(chunks).toString("utf8"));
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("ok");
    });
  });
  return new Promise((resolve) => {
    server.listen(port, "127.0.0.1", () => resolve({ server, bodies }));
  });
}

function close(server) {
  return new Promise((resolve) => server.close(resolve));
}

async function formAction(page, origin, query) {
  await page.goto(`${origin}/${query}`, { waitUntil: "domcontentloaded" });
  return page.locator("#f").evaluate((form) => form.action);
}

async function submitSecret(page, origin, query, value) {
  await page.goto(`${origin}/${query}`, { waitUntil: "domcontentloaded" });
  await page.locator("#secret").fill(value);
  await Promise.all([
    page.waitForURL(/127\.0\.0\.1/),
    page.locator("button[type=submit]").click(),
  ]);
}

const failures = [];
function assert(cond, msg) {
  if (!cond) failures.push(msg);
  process.stdout.write(`${cond ? "PASS" : "FAIL"}  ${msg}\n`);
}

const staticSite = await serveStatic();
const origin = `http://127.0.0.1:${staticSite.port}`;
const r8765 = await startReceiver(8765);
const r9001 = await startReceiver(9001);

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage();

try {
  const actionDefault = await formAction(page, origin, "");
  assert(
    actionDefault === "http://127.0.0.1:8765/",
    `default action is 8765 (got ${actionDefault})`
  );

  const action9001 = await formAction(page, origin, "?port=9001");
  assert(
    action9001 === "http://127.0.0.1:9001/",
    `?port=9001 targets 9001 (got ${action9001})`
  );

  const actionAbc = await formAction(page, origin, "?port=abc");
  assert(
    actionAbc === "http://127.0.0.1:8765/",
    `?port=abc falls back to 8765 (got ${actionAbc})`
  );

  const actionLow = await formAction(page, origin, "?port=80");
  assert(
    actionLow === "http://127.0.0.1:8765/",
    `?port=80 falls back to 8765 (got ${actionLow})`
  );

  await page.goto(`${origin}/?label=${encodeURIComponent("Figma personal access token extra padding 123")}`, {
    waitUntil: "domcontentloaded",
  });
  const labelText = await page.locator("#secret-label").textContent();
  assert(labelText.length <= 60, `?label= truncated to 60 chars (got ${labelText.length})`);
  assert(labelText.startsWith("Figma personal access token"), `?label= updates visible text (got ${labelText})`);

  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
  assert(
    csp === "default-src 'none'; script-src 'self'; style-src 'self'; form-action http://127.0.0.1:*; base-uri 'none'; frame-ancestors 'none'",
    "CSP meta matches spec"
  );

  await submitSecret(page, origin, "", "dummy-test-123");
  assert(
    r8765.bodies[0] === "secret=dummy-test-123",
    `receiver 8765 got secret=dummy-test-123 (got ${JSON.stringify(r8765.bodies[0])})`
  );

  await submitSecret(page, origin, "?port=9001", "dummy-test-123");
  assert(
    r9001.bodies[0] === "secret=dummy-test-123",
    `receiver 9001 got secret=dummy-test-123 (got ${JSON.stringify(r9001.bodies[0])})`
  );
} finally {
  await browser.close();
  await close(r8765.server);
  await close(r9001.server);
  await close(staticSite.server);
}

if (failures.length) {
  process.stderr.write(`\n${failures.length} failure(s)\n`);
  process.exit(1);
}
process.stdout.write("\nAll checks passed.\n");
