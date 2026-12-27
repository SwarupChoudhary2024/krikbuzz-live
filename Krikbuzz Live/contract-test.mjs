// Contract test against a running server. Needs Node 22+.
// Usage: node contract-test.mjs https://your-backend-url
import assert from "node:assert/strict";
import test from "node:test";

const BASE = (process.argv[2] || process.env.API_URL || "http://localhost:8080").replace(/\/$/, "");
const call = async (path, options = {}) => {
  const res = await fetch(BASE + path, { ...options, headers: { "Content-Type": "application/json", ...options.headers } });
  return { status: res.status, body: await res.json().catch(() => null) };
};
const post = (path, data, token) => call(path, {
  method: "POST", body: JSON.stringify(data), headers: token ? { Authorization: `Bearer ${token}` } : {},
});

test("health", async () => {
  assert.deepEqual((await call("/api/health")).body, { status: "ok" });
});

test("signup, login, and roles", async () => {
  const user = { email: `test${Date.now()}@example.com`, password: "Test@1234", name: "Contract Test" };
  assert.ok((await post("/api/auth/signup", user)).body.token);
  const { body } = await post("/api/auth/login", user);
  assert.ok(body.token);
  assert.equal((await post("/api/matches/demo/simulate", {}, body.token)).status, 403);
  assert.equal((await post("/api/matches/demo/predictions", {})).status, 401);
});

test("balls since seq are in order", async () => {
  assert.ok(Array.isArray((await call("/api/matches")).body));
  const { balls } = (await call("/api/matches/demo/balls")).body;
  assert.ok(balls.every((b, i) => i === 0 || b.seq > balls[i - 1].seq));
});

test("websocket sends balls without a token", { timeout: 20000 }, async () => {
  const ws = new WebSocket(`${BASE.replace(/^http/, "ws")}/ws?matchId=demo&since=0`);
  const ball = await new Promise((resolve, reject) => {
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.type === "ball") resolve(m); };
    ws.onerror = () => reject(new Error("socket error"));
    ws.onclose = () => reject(new Error("socket closed"));
  });
  assert.ok(Number.isInteger(ball.seq));
  ws.close();
});
