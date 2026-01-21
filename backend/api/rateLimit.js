const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_REQUESTS = 1000; // Increased for testing

const ipStore = new Map();

function rateLimit(req, res) {
  const ip =
    req.headers["x-forwarded-for"]?.split(",")[0] ||
    req.socket.remoteAddress;

  // --- DEV WHITELIST ---
  // If the request comes from your own computer, ignore the limit
  if (ip === '::1' || ip === '127.0.0.1' || ip.includes('127.0.0.1')) {
    return true; 
  }

  const now = Date.now();

  if (!ipStore.has(ip)) {
    ipStore.set(ip, { count: 1, start: now });
    return true;
  }

  const record = ipStore.get(ip);

  // Reset window if time has passed
  if (now - record.start > WINDOW_MS) {
    ipStore.set(ip, { count: 1, start: now });
    return true;
  }

  // Limit exceeded for external IPs
  if (record.count >= MAX_REQUESTS) {
    console.warn(`[SECURITY] Rate limit hit by IP: ${ip}`);
    res.writeHead(429, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        error: "Too many requests. You have been temporarily throttled."
      })
    );
    return false;
  }

  record.count++;
  return true;
}

module.exports = { rateLimit };
