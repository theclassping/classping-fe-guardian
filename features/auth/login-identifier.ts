/** The login body the backend accepts: an email or a phone number, never both. */
export type LoginIdentifier = { email: string } | { phone_number: string };

/**
 * Reads what the guardian typed in the single login field. Anything with an "@" is an email;
 * otherwise spaces, dashes, dots and brackets are dropped so "0812-3456 7890" is sent as "081234567890".
 */
export function parseLoginIdentifier(value: string): LoginIdentifier | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.includes("@")) return { email: trimmed };
  const phone = trimmed.replace(/[\s\-.()]/g, "");
  return /^\+?\d{6,15}$/.test(phone) ? { phone_number: phone } : null;
}
