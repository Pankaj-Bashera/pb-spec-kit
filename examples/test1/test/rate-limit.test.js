import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { createRateLimitMiddleware } from "../src/rate-limit.js";
import { createInMemoryRateLimitStore } from "../src/rate-limit-store.js";

function makeRequest({ method = "GET", url = "/api/items", address = "192.0.2.1" } = {}) {
  return {
    method,
    url,
    socket: { remoteAddress: address },
    headers: { "x-forwarded-for": "198.51.100.7" },
  };
}

function makeResponse() {
  return {
    headers: {},
    writeHead(status, headers) {
      this.statusCode = status;
      this.headers = headers;
    },
    end(body) {
      this.body = body;
    },
  };
}

function makeLogger() {
  return { error() {} };
}

test("allows requests up to the configured limit", async (t) => {
  const store = createInMemoryRateLimitStore();
  t.after(() => store.close());

  assert.deepEqual(await store.consume("client-a", 2, 60_000), {
    status: "allowed",
  });
  assert.deepEqual(await store.consume("client-a", 2, 60_000), {
    status: "allowed",
  });
  assert.deepEqual(await store.consume("client-a", 2, 60_000), {
    status: "limited",
    retryAfterSeconds: 60,
  });
});

test("resets a bucket lazily after its window expires", async (t) => {
  let currentTime = 1_000;
  const store = createInMemoryRateLimitStore({
    maxKeys: 1,
    now: () => currentTime,
  });
  t.after(() => store.close());

  assert.equal((await store.consume("client-a", 1, 1_000)).status, "allowed");
  currentTime += 1_000;
  assert.equal((await store.consume("client-a", 1, 1_000)).status, "allowed");
  assert.equal(store.size, 1);
});

test("sweeps expired buckets periodically", async (t) => {
  let currentTime = 1_000;
  const store = createInMemoryRateLimitStore({
    cleanupIntervalMs: 5,
    now: () => currentTime,
  });
  t.after(() => store.close());

  await store.consume("client-a", 1, 10);
  currentTime += 10;

  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(store.size, 0);
});

test("cleanup timer does not keep a process alive", () => {
  const moduleUrl = new URL("../src/rate-limit-store.js", import.meta.url).href;
  const script = `import(${JSON.stringify(moduleUrl)}).then(({ createInMemoryRateLimitStore }) => createInMemoryRateLimitStore())`;
  const child = spawnSync(
    process.execPath,
    ["--input-type=module", "-e", script],
    { timeout: 2_000, encoding: "utf8" },
  );

  assert.ifError(child.error);
  assert.equal(child.status, 0, child.stderr);
});

test("does not evict active buckets when maxKeys is reached", async (t) => {
  let currentTime = 1_000;
  const store = createInMemoryRateLimitStore({
    maxKeys: 1,
    now: () => currentTime,
  });
  t.after(() => store.close());

  assert.equal((await store.consume("client-a", 1, 1_000)).status, "allowed");
  assert.deepEqual(await store.consume("client-b", 1, 1_000), {
    status: "capacity",
    retryAfterSeconds: 1,
  });
  assert.deepEqual(await store.consume("client-a", 1, 1_000), {
    status: "limited",
    retryAfterSeconds: 1,
  });
  assert.equal(store.size, 1);

  currentTime += 1_000;
  assert.equal((await store.consume("client-b", 1, 1_000)).status, "allowed");
  assert.equal(store.size, 1);
});

test("keeps counters independent across store instances", async (t) => {
  const first = createInMemoryRateLimitStore();
  const second = createInMemoryRateLimitStore();
  t.after(() => {
    first.close();
    second.close();
  });

  assert.equal((await first.consume("client-a", 1, 60_000)).status, "allowed");
  assert.equal((await second.consume("client-a", 1, 60_000)).status, "allowed");
  assert.equal((await first.consume("client-a", 1, 60_000)).status, "limited");
  assert.equal((await second.consume("client-a", 1, 60_000)).status, "limited");
});

test("clears buckets on reset and closes its cleanup timer", async (t) => {
  const store = createInMemoryRateLimitStore();
  t.after(() => store.close());

  await store.consume("client-a", 1, 60_000);
  store.reset();
  assert.equal(store.size, 0);
  assert.equal((await store.consume("client-a", 1, 60_000)).status, "allowed");

  store.close();
  await assert.rejects(store.consume("client-b", 1, 60_000), /closed/);
});

test("rejects invalid maxKeys configuration", () => {
  assert.throws(() => createInMemoryRateLimitStore({ maxKeys: 0 }), /maxKeys/);
});

test("uses socket peer identity and ignores forwarded IP headers", async (t) => {
  const keys = [];
  const store = {
    async consume(key) {
      keys.push(key);
      return { status: "allowed" };
    },
  };
  const middleware = createRateLimitMiddleware({ store, logger: makeLogger() });
  const res = makeResponse();
  let continued = false;

  await middleware(makeRequest(), res, () => {
    continued = true;
  });

  assert.equal(continued, true);
  assert.deepEqual(JSON.parse(keys[0]), [
    "anonymous",
    "192.0.2.1",
    "default",
  ]);
});

test("uses an injected authenticated identity", async (t) => {
  const keys = [];
  const recordingStore = {
    async consume(key) {
      keys.push(JSON.parse(key));
      return { status: "allowed" };
    },
  };
  const middleware = createRateLimitMiddleware({
    store: recordingStore,
    resolveIdentity: () => ({ type: "authenticated", id: "account-7" }),
    logger: makeLogger(),
  });

  await middleware(makeRequest(), makeResponse(), () => {});

  assert.deepEqual(keys[0], ["authenticated", "account-7", "default"]);
});

test("enforces the default authenticated limit", async (t) => {
  const store = createInMemoryRateLimitStore();
  t.after(() => store.close());
  const middleware = createRateLimitMiddleware({
    store,
    resolveIdentity: () => ({ type: "authenticated", id: "account-7" }),
    logger: makeLogger(),
  });
  let continued = 0;
  let rejected;

  for (let i = 0; i < 101; i += 1) {
    const res = makeResponse();
    await middleware(makeRequest(), res, () => {
      continued += 1;
    });
    if (res.statusCode === 429) {
      rejected = res;
    }
  }

  assert.equal(continued, 100);
  assert.equal(rejected.headers["Retry-After"], "60");
});

test("enforces the default anonymous limit and supplies retry guidance", async (t) => {
  const store = createInMemoryRateLimitStore();
  t.after(() => store.close());
  const middleware = createRateLimitMiddleware({ store, logger: makeLogger() });
  let continued = 0;
  let rejected;

  for (let i = 0; i < 31; i += 1) {
    const res = makeResponse();
    await middleware(makeRequest(), res, () => {
      continued += 1;
    });
    if (res.statusCode === 429) {
      rejected = res;
    }
  }

  assert.equal(continued, 30);
  assert.equal(rejected.headers["Retry-After"], "60");
});

test("applies stricter route policy in addition to the default policy", async (t) => {
  const store = createInMemoryRateLimitStore();
  t.after(() => store.close());
  const middleware = createRateLimitMiddleware({
    store,
    routePolicies: {
      "GET /api/items": { anonymous: { limit: 2 } },
    },
    logger: makeLogger(),
  });
  let continued = 0;
  const responses = [];

  for (let i = 0; i < 3; i += 1) {
    const res = makeResponse();
    responses.push(res);
    await middleware(makeRequest(), res, () => {
      continued += 1;
    });
  }

  assert.equal(continued, 2);
  assert.equal(responses[2].statusCode, 429);
  assert.equal(responses[2].headers["Retry-After"], "60");
});

test("rejects route policies that weaken the default policy", () => {
  const store = { async consume() { return { status: "allowed" }; } };
  assert.throws(
    () =>
      createRateLimitMiddleware({
        store,
        routePolicies: {
          "GET /api/items": { anonymous: { limit: 31 } },
        },
        logger: makeLogger(),
      }),
    /cannot weaken/,
  );
});

test("fails closed with 503 when the store throws", async () => {
  const middleware = createRateLimitMiddleware({
    store: { async consume() { throw new Error("store details"); } },
    logger: makeLogger(),
  });
  const res = makeResponse();
  let continued = false;

  await middleware(makeRequest(), res, () => {
    continued = true;
  });

  assert.equal(continued, false);
  assert.equal(res.statusCode, 503);
  assert.equal(res.body.includes("store details"), false);
});

test("maps a store capacity outcome to 429 with Retry-After", async () => {
  const middleware = createRateLimitMiddleware({
    store: {
      async consume() {
        return { status: "capacity", retryAfterSeconds: 12 };
      },
    },
    logger: makeLogger(),
  });
  const res = makeResponse();
  let continued = false;

  await middleware(makeRequest(), res, () => {
    continued = true;
  });

  assert.equal(continued, false);
  assert.equal(res.statusCode, 429);
  assert.equal(res.headers["Retry-After"], "12");
});

test("maps actual maxKeys exhaustion to 429 without evicting active clients", async (t) => {
  const store = createInMemoryRateLimitStore({ maxKeys: 2 });
  t.after(() => store.close());
  const middleware = createRateLimitMiddleware({
    store,
    routePolicies: {
      "GET /api/items": { anonymous: { limit: 1 } },
    },
    logger: makeLogger(),
  });
  const first = makeResponse();
  const second = makeResponse();
  const firstAgain = makeResponse();
  const next = () => {};

  await middleware(makeRequest({ address: "192.0.2.1" }), first, next);
  await middleware(makeRequest({ address: "192.0.2.2" }), second, next);
  await middleware(makeRequest({ address: "192.0.2.1" }), firstAgain, next);

  assert.equal(first.statusCode, undefined);
  assert.equal(second.statusCode, 429);
  assert.equal(second.headers["Retry-After"], "60");
  assert.equal(firstAgain.statusCode, 429);
  assert.equal(store.size, 2);
});

test("requires Retry-After for capacity outcomes", async () => {
  const middleware = createRateLimitMiddleware({
    store: {
      async consume() {
        return { status: "capacity" };
      },
    },
    logger: makeLogger(),
  });
  const res = makeResponse();

  await middleware(makeRequest(), res, () => {});

  assert.equal(res.statusCode, 503);
});
