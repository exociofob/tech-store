export type PaymentForm = { action: string; data: string; signature: string };

/** Переход на страницу оплаты LiqPay: она принимает только POST-форму. */
export function redirectToPayment(form: PaymentForm) {
  const el = document.createElement("form");
  el.method = "POST";
  el.action = form.action;
  el.acceptCharset = "utf-8";
  for (const [name, value] of [["data", form.data], ["signature", form.signature]]) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    el.appendChild(input);
  }
  document.body.appendChild(el);
  el.submit();
}
