# Implementation Tasks: Public API Rate Limiting

- **Plan Reference:** `plan.md`

## Phase 1: Setup & Foundations
- [x] **T001** [P] `src/rate-limit-store.js` — Implement the asynchronous in-memory store with per-key 60-second buckets, atomic consume decisions, configurable `maxKeys` defaulting to 10,000, lazy expiry purge on access, and a periodic cleanup sweep whose timer is `unref()`'d. Never evict active buckets; when full after purging expired entries, return a capacity outcome with retry timing for the earliest expiry. Include reset and close support. (FR-4, FR-8, FR-10, NFR-2, NFR-3)

## Phase 2: Core Implementation
- [x] **T002** `src/rate-limit.js` — Implement client identity resolution, default authenticated (100/minute) and anonymous (30/minute) policies, stricter route-policy support, and allow/limited/capacity/unavailable outcomes. Use the socket peer IP by default; do not trust forwarded-IP headers. Return safe HTTP 429 responses with `Retry-After` for quota and capacity outcomes; fail closed with HTTP 503 on actual store errors. (Depends on: T001) (FR-1, FR-2, FR-3, FR-5, FR-6, FR-7, FR-9, FR-10, NFR-1)
- [x] **T003** `src/server.js` — Inject or create the store and identity resolver in `createApp`, apply rate limiting before `GET /api/items`, and preserve existing `/health` and 404 behavior. (Depends on: T002) (FR-1, FR-5, FR-6, FR-9)

## Phase 3: Tests & Verification
- [x] **T004** [P] `test/rate-limit.test.js` — Add Node `node:test` coverage for store window expiry/reset, lazy and periodic expired-key cleanup, exact-limit acceptance and next-request rejection, configurable `maxKeys`, capacity-full rejection with HTTP 429 and earliest-expiry `Retry-After` without evicting active keys, default and stricter policies, injected authenticated identity, anonymous source-IP identity, ignored untrusted forwarded headers, store-error HTTP 503, same-instance consistency, and independent store instances. (Depends on: T001, T002) (FR-2, FR-3, FR-4, FR-6, FR-7, FR-8, FR-9, FR-10, NFR-1, NFR-2, NFR-3)
- [x] **T005** `test/server.test.js` — Add HTTP integration coverage proving allowed requests reach `/api/items`, quota/capacity rejections return 429 before route processing, actual store failures return 503 without endpoint processing, and `/health` plus not-found behavior remain unchanged. (Depends on: T003) (FR-1, FR-5, FR-6, FR-7, FR-9, FR-10, NFR-1)
- [x] **T006** `package.json` — Run the existing `npm test` script and confirm the complete Node test suite passes. (Depends on: T004, T005)
