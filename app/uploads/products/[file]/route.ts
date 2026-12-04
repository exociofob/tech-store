import { readProductImage } from "@/lib/productImages";

/** Отдаёт фото товаров, загруженные через админку (см. lib/productImages.ts). */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const image = await readProductImage(file);
  if (!image) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(image.data), {
    headers: {
      "Content-Type": image.contentType,
      // Имя файла уникально и не меняется — можно кэшировать навсегда
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
