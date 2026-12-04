import { randomUUID } from "crypto";
import { mkdir, readFile, unlink, writeFile } from "fs/promises";
import path from "path";
import { PRODUCT_LIMITS } from "@/lib/productLimits";

/**
 * Фото товаров, загруженные из админки.
 * Лежат в папке `uploads/products` в корне проекта (не в `public/`: `next start`
 * не отдаёт файлы, добавленные в `public/` после сборки) и раздаются
 * маршрутом `app/uploads/products/[file]/route.ts` по адресу `/uploads/products/<файл>`.
 */
export const UPLOAD_DIR = path.join(process.cwd(), "uploads", "products");
export const UPLOAD_URL_PREFIX = "/uploads/products/";

const TYPES = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
} as const;

type Ext = keyof typeof TYPES;

const FILE_NAME_RE = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

/** Определяет формат по первым байтам файла, а не по имени или заявленному типу. */
function detectExt(buf: Buffer): Ext | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (
    buf.length >= 8 &&
    buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "png";
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

export async function saveProductImage(file: File): Promise<{ url: string } | { error: string }> {
  if (file.size === 0) return { error: "Файл порожній" };
  if (file.size > PRODUCT_LIMITS.maxImageBytes) return { error: "Файл більший за 5 МБ" };

  const buf = Buffer.from(await file.arrayBuffer());
  const ext = detectExt(buf);
  if (!ext) return { error: "Підтримуються лише JPG, PNG та WebP" };

  const name = `${randomUUID()}.${ext}`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), buf);
  return { url: UPLOAD_URL_PREFIX + name };
}

/** Читает загруженный файл по имени. `null`, если имя некорректное или файла нет. */
export async function readProductImage(name: string) {
  const match = FILE_NAME_RE.exec(name);
  if (!match) return null;
  try {
    const data = await readFile(path.join(UPLOAD_DIR, name));
    return { data, contentType: TYPES[match[1] as Ext] };
  } catch {
    return null;
  }
}

/** Удаляет загруженное фото. Картинки из `public/images` (seed) не трогает. */
export async function deleteProductImage(url: string | null | undefined) {
  if (!url?.startsWith(UPLOAD_URL_PREFIX)) return;
  const name = url.slice(UPLOAD_URL_PREFIX.length);
  if (!FILE_NAME_RE.test(name)) return;
  await unlink(path.join(UPLOAD_DIR, name)).catch(() => {});
}

/** Допустимое значение `Product.image`: фото из seed или загруженное через админку. */
export function isAllowedImageUrl(url: string) {
  if (url.startsWith(UPLOAD_URL_PREFIX)) return FILE_NAME_RE.test(url.slice(UPLOAD_URL_PREFIX.length));
  return /^\/images\/[\w.-]+\.(png|jpe?g|webp|avif|gif)$/i.test(url);
}
