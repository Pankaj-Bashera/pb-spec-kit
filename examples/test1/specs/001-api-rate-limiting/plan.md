# Technical Plan: Public API Rate Limiting

- **Spec Reference:** `spec.md`
- **Constitution Check:** Pass

## 1. Architecture Overview
The application is a dependency-free Node.js ES module using the built-in `node:http` server. Add a small rate-limit middleware/function that runs before the existing `GET /api/items` handler. Keep `GET /health` and unmatched routes unchanged.

The middleware resolves a client identity, evaluates the default policy and any stricter route policy, asks an asynchronous store to consume the applicable quota, then either continues to the route handler or returns a rejection. `createApp` accepts optional store and identity-resolver overrides for tests and future integrations. The current server has no authentication, so its callers use the anonymous source-IP policy. Use `req.socket.remoteAddress` as the source IP and ignore forwarded-IP headers; no trusted-proxy configuration currently exists.

The default store is in-memory and scoped to one server process. It lazily purges expired buckets on access and runs a periodic, unref'd cleanup sweep. Its configurable `maxKeys` defaults to 10,000 active buckets. The store never evicts active buckets; if it is still full after purging expired entries, it rejects creation of a new bucket with a capacity outcome and retry timing based on the earliest active bucket expiry. Middleware maps this capacity outcome to HTTP 429 with `Retry-After`; actual store errors remain HTTP 503. This meets the clarified single-process demo scope but does not provide limits shared across separate processes or hosts. Adding a shared adapter such as Redis is explicitly deferred.

## 2. Data Model & Interfaces
- **Policy:** A request limit and a 60-second window, selected for the client category and route. Defaults are 100 requests per minute for authenticated identities when supplied by the application and 30 requests per minute for anonymous source IPs. Route-specific policies may be stricter and must not weaken the applicable default.
- **Store contract:** An asynchronous `consume(key, limit, windowMs)` operation returns an allowed, limited, capacity-full, or unavailable result. The in-memory implementation must evaluate and update a bucket without yielding between those steps. It supports configurable `maxKeys` (default 10,000), lazy expiry purge on access, and a periodic cleanup timer that is `unref()`'d. It never evicts unexpired buckets; a capacity-full result includes retry timing for the earliest bucket expiry. A `reset` and `close` operation support isolated tests and cleanup.
- **Identity:** An injected identity resolver may return an authenticated API-key/account identity when the application supplies one; the current default resolver uses `req.socket.remoteAddress` because the app has no authentication layer. Adding authentication is out of scope. Ignore forwarded-IP headers unless trusted-proxy support is separately configured.
- **HTTP behavior:** Allowed requests continue to the route handler. Quota-limit and capacity-full outcomes return HTTP `429 Too Many Requests`, a safe JSON error, and `Retry-After` when determinable. Actual store failures return HTTP `503 Service Unavailable` without invoking the route handler.
- **Scope limitation:** In-memory quotas are per process. They reset when the process restarts and are not coordinated across multiple instances. A future shared adapter requires a separate plan and dependency/infrastructure approval.

## 3. File Impact Map
| Action | Path | Purpose |
| :--- | :--- | :--- |
| Create | `src/rate-limit-store.js` | Define the asynchronous store contract and provide the bounded in-memory implementation with expiry cleanup and capacity outcomes. |
| Create | `src/rate-limit.js` | Resolve request identity, apply default/route policies, and produce allow, quota/capacity 429, or store-error 503 outcomes. |
| Modify | `src/server.js` | Create or accept the store, apply rate limiting before `GET /api/items`, and preserve `/health` and 404 behavior. |
| Create | `test/rate-limit.test.js` | Test store window/count behavior, lazy/periodic expiry cleanup, maxKeys capacity, retry timing, reset, and middleware decisions using Node's built-in test runner. |
| Create | `test/server.test.js` | Test the public route, response codes and retry guidance, fail-closed behavior, and unchanged health/not-found routes. |

## 4. Technical Decisions & Tradeoffs
- **Decision:** Use Node.js built-ins and no new dependencies — **Rationale:** `package.json` declares an ES-module Node app with `node --test` and no dependencies; this follows the constitution.
- **Decision:** Keep the store asynchronous and injectable, with an in-memory implementation — **Rationale:** Meets the requested demo scope and allows tests or a future adapter to use the same middleware contract.
- **Decision:** Bound the in-memory store to configurable `maxKeys` (default 10,000), purge expired keys lazily and periodically, and never evict active keys — **Rationale:** Prevents unbounded state growth without allowing active clients to bypass limits through eviction.
- **Decision:** Reject new identities with HTTP 429 and the earliest active bucket's retry time when `maxKeys` is full — **Rationale:** Preserves active clients' counters, avoids unsafe eviction, and returns a retry path without treating actual store errors as successful requests.
- **Decision:** Apply limits only to `GET /api/items`; leave `/health` unthrottled — **Rationale:** `/api/items` is the current public API route; `/health` is the health-check endpoint and should remain available for service probes.
- **Decision:** Use the socket peer IP and ignore forwarded headers — **Rationale:** The app has no trusted-proxy configuration, so forwarded client data cannot be trusted.
- **Decision:** Treat all current requests as anonymous — **Rationale:** No authentication mechanism or authenticated request context exists, and changing authentication is out of scope.
- **Decision:** Keep cross-instance coordination and Redis out of this phase — **Rationale:** The clarified scope is a single-process demo; external infrastructure is not present or authorized.

## 5. Verification Strategy
- **Unit Tests:** Verify anonymous identity selection; default and stricter policy selection; 30-request anonymous limit boundary; allow at the limit and reject the next request; retry timing; lazy and periodic expiry cleanup; configurable `maxKeys`; capacity-full HTTP 429 timing without active-key eviction; store errors; and reset/close behavior.
- **Integration / E2E:** Verify allowed `GET /api/items` requests return the existing payload; quota and capacity rejections return HTTP 429 before route processing; actual store failure returns HTTP 503; forwarded headers do not override the socket peer; `/health` and 404 responses remain unchanged.
- **Authenticated Policy:** Verify the 100-request policy through the store/policy interface using an injected authenticated identity. Do not add authentication to the server as part of this feature.
- **Process Scope:** Confirm separate store instances have independent counters; do not claim cross-instance consistency.
