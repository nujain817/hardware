/**
 * Password rules for new accounts and password changes. Supabase stores only a bcrypt hash of the
 * password (a one-way scramble that can't be turned back into the password), never the password itself.
 */
export const MIN_PASSWORD = 8;

const COMMON = new Set([
  "password", "password1", "password123", "12345678", "123456789", "1234567890", "qwerty123", "qwertyui",
  "iloveyou", "11111111", "00000000", "abcd1234", "abc12345", "welcome1", "welcome123", "admin123",
  "india123", "letmein1", "sunshine1", "princess1", "football1", "monkey123", "passw0rd", "p@ssw0rd",
  "sovelle1", "sovelle123",
]);

/** An error code for the login page, or null when the password is acceptable. */
export function passwordProblem(password: string, email = ""): "short" | "weak" | "common" | null {
  if (password.length < MIN_PASSWORD) return "short";
  if (password.length > 72) return "weak"; // bcrypt only reads the first 72 bytes
  if (!/[a-z]/i.test(password) || !/\d/.test(password)) return "weak";
  const lower = password.toLowerCase();
  const user = email.split("@")[0]?.toLowerCase() ?? "";
  if (COMMON.has(lower) || (user.length >= 4 && lower.includes(user))) return "common";
  return null;
}
