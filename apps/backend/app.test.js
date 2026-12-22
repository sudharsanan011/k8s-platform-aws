const { test } = require("node:test");
const assert = require("node:assert");
const { createApp } = require("./app");

function fakePool(overrides = {}) {
  return { query: async () => ({ rows: [] }), ...overrides };
}

async function withServer(pool, fn) {
  const server = createApp(pool).listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn(base);
  } finally {
    server.close();
  }
}

const post = (base, body) =>
  fetch(`${base}/api/items`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

test("healthz stays 200 even when the database is down", async () => {
  const pool = fakePool({ query: async () => { throw new Error("db down"); } });
  await withServer(pool, async (base) => {
    assert.strictEqual((await fetch(`${base}/healthz`)).status, 200);
  });
});

test("readyz is 200 when the database answers", async () => {
  await withServer(fakePool(), async (base) => {
    assert.strictEqual((await fetch(`${base}/readyz`)).status, 200);
  });
});

test("readyz is 503 when the database is down", async () => {
  const pool = fakePool({ query: async () => { throw new Error("db down"); } });
  await withServer(pool, async (base) => {
    assert.strictEqual((await fetch(`${base}/readyz`)).status, 503);
  });
});

test("POST rejects empty text", async () => {
  await withServer(fakePool(), async (base) => {
    assert.strictEqual((await post(base, { text: "   " })).status, 400);
  });
});

test("POST rejects text over 200 characters", async () => {
  await withServer(fakePool(), async (base) => {
    assert.strictEqual((await post(base, { text: "x".repeat(201) })).status, 400);
  });
});

test("POST stores a valid item and returns 201", async () => {
  const pool = fakePool({
    query: async () => ({ rows: [{ id: 1, text: "hello", created_at: "now" }] }),
  });
  await withServer(pool, async (base) => {
    const res = await post(base, { text: "hello" });
    assert.strictEqual(res.status, 201);
    assert.strictEqual((await res.json()).text, "hello");
  });
});

test("GET returns the rows from the database", async () => {
  const pool = fakePool({
    query: async () => ({ rows: [{ id: 2, text: "b" }, { id: 1, text: "a" }] }),
  });
  await withServer(pool, async (base) => {
    const items = await (await fetch(`${base}/api/items`)).json();
    assert.strictEqual(items.length, 2);
  });
});
