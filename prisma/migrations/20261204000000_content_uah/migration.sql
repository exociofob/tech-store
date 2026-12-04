-- Контент на украинском и цены в гривнах.
-- Схема не меняется, только данные. На пустой базе ничего не делает.

-- Категории (если украинская уже есть, английскую не трогаем, чтобы не нарушить уникальность)
UPDATE "Category" SET "name" = 'Смартфони'
WHERE "name" = 'Smartphones' AND NOT EXISTS (SELECT 1 FROM "Category" WHERE "name" = 'Смартфони');
UPDATE "Category" SET "name" = 'Ноутбуки'
WHERE "name" = 'Laptops' AND NOT EXISTS (SELECT 1 FROM "Category" WHERE "name" = 'Ноутбуки');
UPDATE "Category" SET "name" = 'Аудіо'
WHERE "name" = 'Audio' AND NOT EXISTS (SELECT 1 FROM "Category" WHERE "name" = 'Аудіо');

-- Пункты выдачи из seed
UPDATE "PickupPoint" SET "name" = 'Відділення «Центр»', "address" = 'Одеса, вул. Дерибасівська, 1', "workingHours" = '09:00–21:00'
WHERE "id" = 'main-point-1';
UPDATE "PickupPoint" SET "name" = 'Відділення «Таїрова»', "address" = 'Одеса, просп. Небесної Сотні, 2', "workingHours" = '10:00–20:00'
WHERE "id" = 'north-point-2';
UPDATE "PickupPoint" SET "name" = 'Відділення «Заболотного»', "address" = 'Одеса, вул. Академіка Заболотного, 50', "workingHours" = '08:00–22:00'
WHERE "id" = 'south-point-3';

-- Доллары → гривны по курсу 41,5, с округлением до гривны.
-- Цены товаров из seed потом можно заменить на «магазинные» скриптом npm run content.
UPDATE "Product" SET "price" = ROUND(("price" * 41.5)::numeric);
UPDATE "OrderItem" SET "price" = ROUND(("price" * 41.5)::numeric);
-- Сумма заказа = сумма позиций, чтобы после округления всё сходилось
UPDATE "Order" o
SET "totalAmount" = COALESCE((SELECT SUM(oi."price" * oi."quantity") FROM "OrderItem" oi WHERE oi."orderId" = o."id"), 0);
