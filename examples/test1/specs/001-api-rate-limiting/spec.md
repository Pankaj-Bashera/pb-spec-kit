# Feature Specification: Public API Rate Limiting

- **Feature ID:** 001-api-rate-limiting
- **Status:** Clarified

## 1. Problem Statement
Public API endpoints can be overwhelmed by excessive or abusive request traffic. Without rate limits, that traffic can consume shared resources, degrade service for legitimate clients, and reduce API availability. The system needs a consistent way to limit request rates while clearly informing clients when they have exceeded an allowed rate.

## 2. User Stories
- As an API operator, I want excessive requests to public endpoints limited so that abusive traffic cannot monopolize service resources.
- As a legitimate API client, I want to know when I have reached a request limit and when I can retry so that I can recover without guessing.
- As a service owner, I want requests within the applicable limits to continue normally so that protection does not unnecessarily disrupt legitimate use.

## 3. Functional Requirements
- **FR-1:** The system must evaluate requests to public API endpoints against an explicit rate-limit policy before processing them.
- **FR-2:** The system must identify authenticated clients by API key or account; requests without an authenticated identity must be grouped by source IP. Forwarded IP information may be used only when supplied by a trusted proxy.
- **FR-3:** The default limit must be 100 requests per minute per authenticated client and 30 requests per minute per anonymous source IP. Policies may set stricter limits for individual public endpoints.
- **FR-4:** For this single-process demo, rate-limit usage must be shared across requests handled by the same server process. Each service instance maintains independent usage; cross-instance consistency is out of scope for this phase.
- **FR-5:** Requests within the applicable limit must continue to the requested endpoint.
- **FR-6:** Requests that exceed the applicable limit must be rejected with HTTP `429 Too Many Requests` before endpoint processing.
- **FR-7:** A rate-limit rejection must provide a safe, understandable response and indicate when the client may retry when that information is available.
- **FR-8:** Once the applicable limit window permits further requests, the client must be able to make requests again without operator intervention.
- **FR-9:** If an operational rate-limit store failure prevents the system from determining whether a request is within its limit, it must fail closed: do not process the endpoint request and return HTTP `503 Service Unavailable`. The bounded-capacity case is handled separately by FR-10.
- **FR-10:** The in-memory store must enforce a configurable `maxKeys` limit, defaulting to 10,000 active buckets. It must purge expired windows lazily on access and through a periodic cleanup sweep that does not keep the process alive. It must not evict active buckets. If capacity remains full after purging expired entries, reject the request with HTTP `429 Too Many Requests` and a `Retry-After` value based on the earliest active bucket expiry.

## 4. Non-Functional Requirements
- **NFR-1:** Rate-limit enforcement must not expose internal implementation details or sensitive information in client responses.
- **NFR-2:** Within a server process, rate-limit decisions must be applied consistently to requests that share the same client identity and policy scope.
- **NFR-3:** The in-memory store must never track more than `maxKeys` buckets, and its periodic cleanup timer must not prevent process shutdown.

## 5. Edge Cases & Failure Modes
- A request reaches the exact configured limit -> allow it; subsequent requests beyond the limit are rejected.
- A client is above its limit -> return HTTP `429` and retry guidance when available; do not process the endpoint request.
- The rate-limiting mechanism is unavailable -> reject the request with HTTP `503 Service Unavailable`; do not process the endpoint request.
- The in-memory store is at capacity after expired entries are purged -> do not evict active buckets; reject with HTTP `429 Too Many Requests` and `Retry-After` for the earliest active bucket expiry.
- Multiple service instances receive requests from the same client -> each instance enforces its own in-memory limit; shared cross-instance enforcement is deferred.
- A request includes forwarded IP information from an untrusted proxy -> do not use that forwarded value to identify the client.

## 6. Out of Scope
- Authentication or authorization policy changes.
- Rate limiting for private or internal endpoints.
- Other abuse-prevention features such as CAPTCHA, fraud detection, or content moderation.
- Cross-instance rate-limit coordination and external shared-store adapters (including Redis).

## 7. Open Questions
- None.
