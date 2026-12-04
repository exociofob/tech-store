export type ToastKind = "success" | "error" | "info";

export type ToastDetail = {
  kind: ToastKind;
  message: string;
  action?: { label: string; href: string };
};

export const TOAST_EVENT = "app-toast";

function show(kind: ToastKind, message: string, action?: ToastDetail["action"]) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<ToastDetail>(TOAST_EVENT, { detail: { kind, message, action } }));
}

/** Всплывающее уведомление. Показывается компонентом <Toaster/> из layout. */
export const toast = {
  success: (message: string, action?: ToastDetail["action"]) => show("success", message, action),
  error: (message: string, action?: ToastDetail["action"]) => show("error", message, action),
  info: (message: string, action?: ToastDetail["action"]) => show("info", message, action),
};

/** Достаёт текст ошибки из ответа API, если он есть. */
export async function errorMessage(res: Response, fallback: string) {
  const data = await res.json().catch(() => null);
  return typeof data?.message === "string" && data.message ? data.message : fallback;
}
