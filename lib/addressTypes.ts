/** Сохранённый адрес доставки. Файл без серверных зависимостей — для клиентских компонентов. */

/** Сколько адресов хранить у покупателя: при переполнении удаляются давно не использованные. */
export const MAX_SAVED_ADDRESSES = 10;

export type AddressKind = "NOVA_POSHTA" | "COURIER";

export type SavedAddress = {
  id: string;
  kind: string; // AddressKind; в БД — строка
  city: string;
  addressLine: string;
  npWarehouseRef: string | null;
};

export function addressTitle(a: Pick<SavedAddress, "kind">) {
  return a.kind === "NOVA_POSHTA" ? "Нова Пошта" : "Кур'єр";
}
