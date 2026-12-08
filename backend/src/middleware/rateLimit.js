/**
 * In-memory fixed/sliding window rate limiter middleware (no external deps).
 */
export const rateLimit = ({
  windowMs = 15 * 60 * 1000,
  max = 100,
  message = "Too many requests, please try again later",
} = {}) => {
  const hits = new Map();

  // Periodic cleanup to avoid unbounded memory growth
  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (entry.resetAt <= now) {
        hits.delete(key);
      }
    }
  }, Math.min(windowMs, 60 * 1000));
  if (cleanupInterval.unref) cleanupInterval.unref();

  return (req, res, next) => {
    if (process.env.DISABLE_RATE_LIMIT === "true") return next();

    const key = `${req.ip || req.socket?.remoteAddress || "unknown"}:${req.baseUrl}${req.path}`;
    const now = Date.now();
    let entry = hits.get(key);

    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }

    entry.count += 1;

    res.setHeader("X-RateLimit-Limit", String(max));
    res.setHeader(
      "X-RateLimit-Remaining",
      String(Math.max(0, max - entry.count)),
    );

    if (entry.count > max) {
      return res.status(429).json({
        success: false,
        error: message,
      });
    }

    next();
  };
};

export default rateLimit;
