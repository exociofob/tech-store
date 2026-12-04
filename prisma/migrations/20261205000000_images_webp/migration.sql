-- Тяжёлые картинки seed пережаты в WebP (до 1000px), старые файлы удалены.
-- Схема не меняется, только пути. Фото, загруженные через админку, не трогаются.

UPDATE "Product" SET "image" = '/images/galaxy24ultra.webp'       WHERE "image" = '/images/galaxy24ultra.jpg';
UPDATE "Product" SET "image" = '/images/oneplus12.webp'           WHERE "image" = '/images/oneplus12.png';
UPDATE "Product" SET "image" = '/images/macbook14pro.webp'        WHERE "image" = '/images/macbook14pro.png';
UPDATE "Product" SET "image" = '/images/mba_13_m3_2024_hero.webp' WHERE "image" = '/images/mba_13_m3_2024_hero.png';
UPDATE "Product" SET "image" = '/images/ROG_Zephyrus_G14.webp'    WHERE "image" = '/images/ROG_Zephyrus_G14.png';
UPDATE "Product" SET "image" = '/images/OnePlus_12R.webp'         WHERE "image" = '/images/OnePlus_12R.png';
