-- Короткий номер заказа и данные получателя
ALTER TABLE "Order" ADD COLUMN "recipientName" TEXT;
ALTER TABLE "Order" ADD COLUMN "recipientPhone" TEXT;
ALTER TABLE "Order" ADD COLUMN "number" SERIAL NOT NULL;

-- Номера начинаются с 1001. Уже существующие заказы нумеруются по дате создания.
UPDATE "Order" o
SET "number" = 1000 + n.rn
FROM (SELECT "id", ROW_NUMBER() OVER (ORDER BY "createdAt", "id") AS rn FROM "Order") n
WHERE o."id" = n."id";

SELECT setval(
  pg_get_serial_sequence('"Order"', 'number'),
  GREATEST((SELECT COALESCE(MAX("number"), 1000) FROM "Order"), 1000)
);

CREATE UNIQUE INDEX "Order_number_key" ON "Order"("number");
