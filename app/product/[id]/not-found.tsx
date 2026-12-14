import NotFoundView from "@/components/NotFoundView";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Товар не знайдено — TechStore" };

export default function ProductNotFound() {
  return (
    <NotFoundView
      title="Товар не знайдено"
      text="Можливо, його видалили з каталогу або посилання неправильне. Подивіться схожі товари в каталозі."
    />
  );
}
