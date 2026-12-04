const priceFormat = new Intl.NumberFormat("uk-UA", { maximumFractionDigits: 2 });

/** Цена в гривнах: «41 999 ₴». Одинаково на сервере и в браузере (локаль задана явно). */
export function formatPrice(value: number) {
  return `${priceFormat.format(value)} ₴`;
}

export const CURRENCY_SIGN = "₴";
