import { normalizeUaPhone } from "./phone";

/** Проверка данных регистрации. Общая для формы и API, без серверных зависимостей. */

export const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 72; // bcrypt учитывает только первые 72 байта
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type RegistrationField = "name" | "email" | "phone" | "password";

export type RegistrationResult =
  | { ok: true; data: { name: string; email: string; phone: string | null; password: string } }
  | { ok: false; field: RegistrationField; message: string };

export function normalizeEmail(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function isValidEmail(email: string) {
  return EMAIL_RE.test(email) && email.length <= 254;
}

/** Проверка пароля: при регистрации и при сбросе. null — пароль подходит. */
export function passwordError(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Пароль має містити щонайменше ${PASSWORD_MIN_LENGTH} символів`;
  }
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_LENGTH) {
    return "Пароль занадто довгий";
  }
  return null;
}

export function validateRegistration(input: {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  password?: unknown;
}): RegistrationResult {
  const name = typeof input.name === "string" ? input.name.trim().replace(/\s+/g, " ") : "";
  if (name.length < 2 || name.length > 100) {
    return { ok: false, field: "name", message: "Вкажіть ім'я (від 2 до 100 символів)" };
  }

  const email = normalizeEmail(input.email);
  if (!isValidEmail(email)) {
    return { ok: false, field: "email", message: "Вкажіть коректний email" };
  }

  const rawPhone = typeof input.phone === "string" ? input.phone.trim() : "";
  let phone: string | null = null;
  if (rawPhone) {
    phone = normalizeUaPhone(rawPhone);
    if (!phone) {
      return { ok: false, field: "phone", message: "Телефон у форматі +380 XX XXX XX XX або залиште поле порожнім" };
    }
  }

  const password = typeof input.password === "string" ? input.password : "";
  const pwError = passwordError(password);
  if (pwError) return { ok: false, field: "password", message: pwError };

  return { ok: true, data: { name, email, phone, password } };
}

export type ProfileResult =
  | { ok: true; data: { name: string; phone: string | null } }
  | { ok: false; field: "name" | "phone"; message: string };

/** Проверка имени и телефона при редактировании профиля — те же правила, что при регистрации. */
export function validateProfile(input: { name?: unknown; phone?: unknown }): ProfileResult {
  const name = typeof input.name === "string" ? input.name.trim().replace(/\s+/g, " ") : "";
  if (name.length < 2 || name.length > 100) {
    return { ok: false, field: "name", message: "Вкажіть ім'я (від 2 до 100 символів)" };
  }
  const rawPhone = typeof input.phone === "string" ? input.phone.trim() : "";
  let phone: string | null = null;
  if (rawPhone) {
    phone = normalizeUaPhone(rawPhone);
    if (!phone) {
      return { ok: false, field: "phone", message: "Телефон у форматі +380 XX XXX XX XX або залиште поле порожнім" };
    }
  }
  return { ok: true, data: { name, phone } };
}
