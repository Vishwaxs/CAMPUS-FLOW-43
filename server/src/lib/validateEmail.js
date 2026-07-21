/**
 * Email-format validation for the auth boundary.
 *
 * Kept dependency-free and side-effect-free so it can be unit-tested in
 * isolation and reused by any route that accepts an email address.
 *
 * The check is intentionally pragmatic rather than a full RFC 5322 parser:
 * it rejects the mistakes that actually reach a signup form (missing `@`,
 * missing domain/TLD, embedded whitespace, over-long input) without
 * bouncing valid addresses that use `+` tags, subdomains, or dotted local
 * parts.
 */

// Max length of an email address per RFC 5321 (§4.5.3.1.3).
const MAX_EMAIL_LENGTH = 254;

// One local part, a single `@`, a domain with at least one dot and a TLD.
// `[^\s@]` forbids whitespace and stray `@` in every segment.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * @param {unknown} email
 * @returns {boolean} true when `email` is a plausibly valid email address.
 */
function isValidEmail(email) {
  if (typeof email !== 'string') {
    return false;
  }
  if (email.length === 0 || email.length > MAX_EMAIL_LENGTH) {
    return false;
  }
  return EMAIL_PATTERN.test(email);
}

module.exports = { isValidEmail, MAX_EMAIL_LENGTH };
