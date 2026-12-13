import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../src/server.js";

async function startServer(server) {
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  return `http://127.0.0.1:${address.port}`;
}

async function stopServer(server) {
  if (server.listening) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

test("keeps health and not-found responses unchanged", async (t) => {
  const server = createApp();
  const baseUrl = await startServer(server);
  t.after(() => stopServer(server));

  const health = await fetch(`${baseUrl}/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: "ok" });

  const notFound = await fetch(`${baseUrl}/missing`);
  assert.equal(notFound.status, 404);
  assert.deepEqual(await notFound.json(), { error: "Not found" });
});

test("allows public API requests and applies route rate limits", async (t) => {
  const server = createApp({
    routePolicies: {
      "GET /api/items": { anonymous: { limit: 1 } },
    },
  });
  const baseUrl = await startServer(server);
  t.after(() => stopServer(server));

  const allowed = await fetch(`${baseUrl}/api/items`);
  assert.equal(allowed.status, 200);
  assert.deepEqual(await allowed.json(), { items: ["alpha", "beta"] });

  const limited = await fetch(`${baseUrl}/api/items`);
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get("retry-after"), "60");
  assert.deepEqual(await limited.json(), {
    error: "rate_limited",
    message: "Request limit reached. Retry after the indicated delay.",
  });
});

test("fails closed with 503 when rate-limit storage errors", async (t) => {
  const server = createApp({
    rateLimitStore: {
      async consume() {
        throw new Error("private store failure");
      },
    },
    logger: { error() {} },
  });
  const baseUrl = await startServer(server);
  t.after(() => stopServer(server));

  const response = await fetch(`${baseUrl}/api/items`);
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    error: "rate_limit_unavailable",
    message: "Rate limiting is temporarily unavailable.",
  });
});

test("rejects new identities at capacity with retry guidance", async (t) => {
  const server = createApp({
    rateLimitStore: {
      async consume() {
        return { status: "capacity", retryAfterSeconds: 7 };
      },
    },
    logger: { error() {} },
  });
  const baseUrl = await startServer(server);
  t.after(() => stopServer(server));

  const response = await fetch(`${baseUrl}/api/items`);
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("retry-after"), "7");
});
