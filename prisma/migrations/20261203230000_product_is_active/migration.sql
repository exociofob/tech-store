-- Скрытие товара из каталога вместо удаления (если товар уже есть в заказах)
ALTER TABLE "Product" ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true;
