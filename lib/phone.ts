/**
 * Приводит украинский номер к виду +380XXXXXXXXX.
 * Принимает «+380 67 123 45 67», «380671234567», «067-123-45-67» и т.п.
 * Возвращает null, если номер не похож на украинский мобильный/городской.
 */
export function normalizeUaPhone(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const digits = input.replace(/\D/g, "");
  let national: string | null = null;
  if (digits.length === 12 && digits.startsWith("380")) national = digits.slice(3);
  else if (digits.length === 10 && digits.startsWith("0")) national = digits.slice(1);
  else if (digits.length === 9) national = digits;
  if (!national || national.startsWith("0")) return null;
  return `+380${national}`;
}

/** +380671234567 → +380 67 123 45 67 */
export function formatUaPhone(phone: string): string {
  const m = phone.match(/^\+380(\d{2})(\d{3})(\d{2})(\d{2})$/);
  return m ? `+380 ${m[1]} ${m[2]} ${m[3]} ${m[4]}` : phone;
}
