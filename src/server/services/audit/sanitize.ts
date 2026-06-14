const BLOCKED_KEYS = new Set([
  "password",
  "secret",
  "token",
  "authorization",
  "cardnumber",
  "cvv",
  "providerref"
]);

function shouldBlockKey(key: string) {
  return BLOCKED_KEYS.has(key.toLowerCase());
}

export function sanitizeAuditPayload(value: unknown): unknown {
  if (value === null || value === undefined) return value;

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeAuditPayload(item));
  }

  if (typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (shouldBlockKey(key)) continue;
      result[key] = sanitizeAuditPayload(entry);
    }
    return result;
  }

  return value;
}
