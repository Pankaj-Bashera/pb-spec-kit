const DEFAULT_MAX_KEYS = 10_000;
const DEFAULT_CLEANUP_INTERVAL_MS = 60_000;

export function createInMemoryRateLimitStore({
  maxKeys = DEFAULT_MAX_KEYS,
  cleanupIntervalMs = DEFAULT_CLEANUP_INTERVAL_MS,
  now = Date.now,
} = {}) {
  if (!Number.isSafeInteger(maxKeys) || maxKeys < 1) {
    throw new TypeError("maxKeys must be a positive safe integer");
  }
  if (!Number.isSafeInteger(cleanupIntervalMs) || cleanupIntervalMs < 1) {
    throw new TypeError("cleanupIntervalMs must be a positive safe integer");
  }
  if (typeof now !== "function") {
    throw new TypeError("now must be a function");
  }

  const buckets = new Map();
  let closed = false;

  function purgeExpired(at) {
    for (const [key, bucket] of buckets) {
      if (bucket.expiresAt <= at) {
        buckets.delete(key);
      }
    }
  }

  function secondsUntil(expiry, at) {
    return Math.max(1, Math.ceil((expiry - at) / 1000));
  }

  async function consume(key, limit, windowMs) {
    if (closed) {
      throw new Error("Rate-limit store is closed");
    }
    if (typeof key !== "string" || key.length === 0) {
      throw new TypeError("key must be a non-empty string");
    }
    if (!Number.isSafeInteger(limit) || limit < 1) {
      throw new TypeError("limit must be a positive safe integer");
    }
    if (!Number.isSafeInteger(windowMs) || windowMs < 1) {
      throw new TypeError("windowMs must be a positive safe integer");
    }

    const at = now();
    let bucket = buckets.get(key);
    if (bucket && bucket.expiresAt <= at) {
      buckets.delete(key);
      bucket = undefined;
    }

    if (!bucket && buckets.size >= maxKeys) {
      purgeExpired(at);
      if (buckets.size >= maxKeys) {
        let earliestExpiry = Infinity;
        for (const activeBucket of buckets.values()) {
          earliestExpiry = Math.min(earliestExpiry, activeBucket.expiresAt);
        }
        return {
          status: "capacity",
          retryAfterSeconds: secondsUntil(earliestExpiry, at),
        };
      }
    }

    if (!bucket) {
      bucket = { count: 0, expiresAt: at + windowMs };
      buckets.set(key, bucket);
    }

    if (bucket.count >= limit) {
      return {
        status: "limited",
        retryAfterSeconds: secondsUntil(bucket.expiresAt, at),
      };
    }

    bucket.count += 1;
    return { status: "allowed" };
  }

  const cleanupTimer = setInterval(() => {
    if (!closed) {
      purgeExpired(now());
    }
  }, cleanupIntervalMs);
  cleanupTimer.unref();

  return {
    consume,
    reset() {
      buckets.clear();
    },
    close() {
      if (!closed) {
        closed = true;
        clearInterval(cleanupTimer);
        buckets.clear();
      }
    },
    get size() {
      return buckets.size;
    },
  };
}
