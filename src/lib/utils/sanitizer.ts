/**
 * Input sanitization utilities to prevent XSS and injection attacks.
 */

const HTML_ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#x27;",
  "/": "&#x2F;",
};

export function escapeHtml(str: string): string {
  return str.replace(/[&<>"'/]/g, (char) => HTML_ENTITIES[char] || char);
}

export function sanitizeInput(input: string): string {
  return input
    .trim()
    .replace(/[<>{}()|;`$\\]/g, "")
    .slice(0, 200);
}

export function detectInputType(
  input: string
): "email" | "username" | "phone" | "name" | "domain" {
  const sanitized = sanitizeInput(input);

  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sanitized)) {
    return "email";
  }

  if (/^\+?[\d\s\-().]{7,15}$/.test(sanitized)) {
    return "phone";
  }

  if (/^[a-zA-Z0-9]([a-zA-Z0-9-]*\.)+[a-zA-Z]{2,}$/.test(sanitized)) {
    return "domain";
  }

  if (/^@?[a-zA-Z0-9_.-]{2,30}$/.test(sanitized) && !sanitized.includes(" ")) {
    return "username";
  }

  return "name";
}

export function normalizeUsername(input: string): string {
  return input.replace(/^@/, "").trim().toLowerCase();
}
