import http from "node:http";
import { createRateLimitMiddleware } from "./rate-limit.js";
import { createInMemoryRateLimitStore } from "./rate-limit-store.js";

export function createApp({
  rateLimitStore,
  rateLimitStoreOptions,
  resolveIdentity,
  routePolicies,
  logger,
} = {}) {
  const ownsRateLimitStore = !rateLimitStore;
  const store =
    rateLimitStore ?? createInMemoryRateLimitStore(rateLimitStoreOptions);
  const rateLimitMiddleware = createRateLimitMiddleware({
    store,
    resolveIdentity,
    routePolicies,
    logger,
  });

  const server = http.createServer(async (req, res) => {
    if (req.url === "/health" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok" }));
      return;
    }

    if (req.url === "/api/items" && req.method === "GET") {
      await rateLimitMiddleware(req, res, () => {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ items: ["alpha", "beta"] }));
      });
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not found" }));
  });

  if (ownsRateLimitStore && typeof store.close === "function") {
    server.on("close", () => store.close());
  }

  return server;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  createApp().listen(3000, () => console.log("Listening on :3000"));
}