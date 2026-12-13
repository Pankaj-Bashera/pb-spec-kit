const WINDOW_MS = 60_000;
const DEFAULT_POLICIES = Object.freeze({
  authenticated: Object.freeze({ limit: 100, windowMs: WINDOW_MS }),
  anonymous: Object.freeze({ limit: 30, windowMs: WINDOW_MS }),
});

function validatePolicy(policy, name) {
  if (
    !policy ||
    !Number.isSafeInteger(policy.limit) ||
    policy.limit < 1 ||
    (policy.windowMs !== undefined &&
      (!Number.isSafeInteger(policy.windowMs) || policy.windowMs !== WINDOW_MS))
  ) {
    throw new TypeError(`${name} must have a positive limit and a 60-second window`);
  }
}

function responseFor(res, status, error, message, retryAfterSeconds) {
  const headers = { "Content-Type": "application/json" };
  if (Number.isSafeInteger(retryAfterSeconds) && retryAfterSeconds > 0) {
    headers["Retry-After"] = String(retryAfterSeconds);
  }
  res.writeHead(status, headers);
  res.end(JSON.stringify({ error, message }));
}

function defaultIdentityResolver(req) {
  const address = req.socket?.remoteAddress;
  if (typeof address !== "string" || address.length === 0) {
    throw new Error("Request has no socket peer address");
  }
  return { type: "anonymous", id: address };
}

function routeKeyFor(req) {
  const pathname = new URL(req.url || "/", "http://localhost").pathname;
  return `${req.method} ${pathname}`;
}

function makeStoreKey(identity, scope) {
  return JSON.stringify([identity.type, String(identity.id), scope]);
}

function failUnavailable(res, logger, error) {
  logger.error("Rate-limit decision unavailable", error);
  responseFor(
    res,
    503,
    "rate_limit_unavailable",
    "Rate limiting is temporarily unavailable.",
  );
}

export function createRateLimitMiddleware({
  store,
  resolveIdentity = defaultIdentityResolver,
  routePolicies = {},
  logger = console,
} = {}) {
  if (!store || typeof store.consume !== "function") {
    throw new TypeError("store must provide consume(key, limit, windowMs)");
  }
  if (typeof resolveIdentity !== "function") {
    throw new TypeError("resolveIdentity must be a function");
  }
  if (!routePolicies || typeof routePolicies !== "object") {
    throw new TypeError("routePolicies must be an object");
  }
  if (!logger || typeof logger.error !== "function") {
    throw new TypeError("logger must provide error(message, error)");
  }

  for (const [route, policies] of Object.entries(routePolicies)) {
    if (!policies || typeof policies !== "object") {
      throw new TypeError(`Route policies for ${route} must be an object`);
    }
    for (const [type, policy] of Object.entries(policies)) {
      validatePolicy(policy, `Route policy ${route} (${type})`);
      const defaultPolicy = DEFAULT_POLICIES[type];
      if (!defaultPolicy || policy.limit > defaultPolicy.limit) {
        throw new TypeError(`Route policy ${route} (${type}) cannot weaken the default limit`);
      }
    }
  }

  return async function rateLimitMiddleware(req, res, next) {
    let identity;
    try {
      identity = await resolveIdentity(req);
    } catch (error) {
      failUnavailable(res, logger, error);
      return;
    }

    if (
      !identity ||
      !["authenticated", "anonymous"].includes(identity.type) ||
      (typeof identity.id !== "string" && typeof identity.id !== "number") ||
      String(identity.id).length === 0
    ) {
      failUnavailable(res, logger, new Error("Identity resolver returned an invalid identity"));
      return;
    }

    const defaultPolicy = DEFAULT_POLICIES[identity.type];
    const applicablePolicies = [
      { scope: "default", policy: defaultPolicy },
    ];
    const routeKey = routeKeyFor(req);
    const routePolicy = routePolicies[routeKey]?.[identity.type];
    if (routePolicy) {
      applicablePolicies.push({ scope: routeKey, policy: routePolicy });
    }

    for (const { scope, policy } of applicablePolicies) {
      let decision;
      try {
        decision = await store.consume(
          makeStoreKey(identity, scope),
          policy.limit,
          policy.windowMs ?? WINDOW_MS,
        );
      } catch (error) {
        failUnavailable(res, logger, error);
        return;
      }

      if (decision?.status === "capacity") {
        if (
          !Number.isSafeInteger(decision.retryAfterSeconds) ||
          decision.retryAfterSeconds < 1
        ) {
          failUnavailable(res, logger, new Error("Capacity result has no valid retry time"));
          return;
        }
        responseFor(
          res,
          429,
          "rate_limited",
          "Request limit reached. Retry after the indicated delay.",
          decision.retryAfterSeconds,
        );
        return;
      }
      if (decision?.status === "limited") {
        responseFor(
          res,
          429,
          "rate_limited",
          "Request limit reached. Retry after the indicated delay.",
          decision.retryAfterSeconds,
        );
        return;
      }
      if (decision?.status !== "allowed") {
        failUnavailable(
          res,
          logger,
          new Error(`Unexpected rate-limit store result: ${decision?.status ?? "missing"}`),
        );
        return;
      }
    }

    next();
  };
}
