import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { saveProductImage } from "@/lib/productImages";

/** Загрузка фото товара: multipart/form-data с полем `file`. Возвращает `{ url }`. */
export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ message: "Оберіть файл" }, { status: 400 });
  }

  try {
    const result = await saveProductImage(file);
    if ("error" in result) return NextResponse.json({ message: result.error }, { status: 400 });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("Product image upload error:", error);
    return NextResponse.json({ message: "Не вдалося зберегти файл" }, { status: 500 });
  }
}
