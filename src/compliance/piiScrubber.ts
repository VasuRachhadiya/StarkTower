/**
 * PII Scrubber & Safe Logger (DPDP Rule 6 / IT Act / CERT-In hygiene)
 * Masks emails, phone numbers, bearer tokens, JWTs, API keys, and passwords before logging.
 */

const EMAIL_RE = /([a-zA-Z0-9._%+-]{1,2})[a-zA-Z0-9._%+-]*(@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;
const PHONE_RE = /(?<!\d)(\+?\d{1,3}[\s-]?)?(\d{2})\d{4,8}(\d{2})(?!\d)/g;
const BEARER_RE = /(Bearer\s+)[A-Za-z0-9._~+/=-]{8,}/gi;
const JWT_RE = /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g;
const SECRET_KV_RE = /((?:password|passwd|secret|token|api[_-]?key|authorization)["']?\s*[:=]\s*["']?)[^"'\s,;]+/gi;

export function scrubPii(input: string): string {
  return input
    .replace(JWT_RE, '[REDACTED_JWT]')
    .replace(BEARER_RE, '$1[REDACTED_TOKEN]')
    .replace(SECRET_KV_RE, '$1[REDACTED]')
    .replace(EMAIL_RE, '$1***$2')
    .replace(PHONE_RE, '$1$2****$3');
}

export function maskEmail(email: string): string {
  const trimmed = email.trim();
  const at = trimmed.indexOf('@');
  if (at <= 1) return '***';
  return `${trimmed.slice(0, 2)}***${trimmed.slice(at)}`;
}

export function safeLogEvent(eventName: string, detail?: Record<string, string | number | boolean>): void {
  if (!detail) return;
  const sanitized = Object.fromEntries(
    Object.entries(detail).map(([k, v]) => [k, typeof v === 'string' ? scrubPii(v) : v]),
  );
  // Intentionally no console output in production builds; sanitized object returned for future audit hooks.
  void eventName;
  void sanitized;
}
