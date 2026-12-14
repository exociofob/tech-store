/**
 * Куда вернуть пользователя после входа или регистрации.
 * Пропускаем только внутренние пути сайта ("/cart", "/product/…"), чтобы
 * ссылка вида /login?callbackUrl=https://evil.example не уводила на чужой сайт.
 */
export function safeCallbackUrl(value: string | null | undefined, fallback = "/"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  // Не возвращаем обратно на сами страницы входа, регистрации и сброса пароля
  if (/^\/(login|register|forgot-password|reset-password)(\/|\?|$)/.test(value)) return fallback;
  return value;
}
