/** Украинское склонение: plural(21, ["товар", "товари", "товарів"]) → "товар" */
export function plural(n: number, forms: [one: string, few: string, many: string]) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}

export const ITEM_FORMS: [string, string, string] = ["товар", "товари", "товарів"];
export const MODEL_FORMS: [string, string, string] = ["модель", "моделі", "моделей"];
export const REVIEW_FORMS: [string, string, string] = ["відгук", "відгуки", "відгуків"];
