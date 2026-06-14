export function normalizePhone(input: string | null | undefined) {
  if (!input) return null;

  const trimmed = input.trim();
  if (!trimmed) return null;

  const prefix = trimmed.startsWith("+") ? "+" : "";
  const digits = trimmed.replace(/[^\d]/g, "");

  return digits ? `${prefix}${digits}` : null;
}
