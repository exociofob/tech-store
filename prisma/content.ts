/**
 * Контент витрины: категории, пункты выдачи, товары. Цены в гривнах.
 * Используется в seed.ts (новая база) и update-content.ts (обновить существующую базу без удаления заказов).
 */

export const CATEGORIES = {
  phones: "Смартфони",
  laptops: "Ноутбуки",
  audio: "Аудіо",
} as const;

export type CategoryKey = keyof typeof CATEGORIES;

export const BRANDS = ["Apple", "Samsung", "Google", "Xiaomi", "OnePlus", "Sony", "Asus"] as const;

export const PICKUP_POINTS = [
  { id: "main-point-1", name: "Відділення «Центр»", address: "Одеса, вул. Дерибасівська, 1", workingHours: "09:00–21:00" },
  { id: "north-point-2", name: "Відділення «Таїрова»", address: "Одеса, просп. Небесної Сотні, 2", workingHours: "10:00–20:00" },
  { id: "south-point-3", name: "Відділення «Заболотного»", address: "Одеса, вул. Академіка Заболотного, 50", workingHours: "08:00–22:00" },
];

type Spec = { name: string; value: string };

export type ProductContent = {
  name: string;
  brand: (typeof BRANDS)[number];
  category: CategoryKey;
  price: number;
  /** Фото по порядку: первое — главное (карточка, корзина). */
  images: string[];
  description: string;
  specs: Spec[];
};

/** 3 фото товара с разных сторон: public/images/products/<slug>-1..3.webp */
const gallery = (slug: string) => [1, 2, 3].map((n) => `/images/products/${slug}-${n}.webp`);

export const PRODUCTS: ProductContent[] = [
  {
    name: "iPhone 15 Pro",
    brand: "Apple",
    category: "phones",
    price: 47999,
    images: gallery("iphone-15-pro"),
    description:
      "Перший iPhone з титановим корпусом: він помітно легший за 14 Pro, а рамка менше дряпається. Чип A17 Pro тягне консольні ігри з апаратним трасуванням променів.\n\nЗамість перемикача беззвучного режиму — кнопка дії, на яку можна призначити ліхтарик, камеру чи будь-яку команду. Роз'єм USB-C з USB 3 переносить відео з iPhone на диск до 20 разів швидше, ніж Lightning.",
    specs: [
      { name: "Екран", value: "6,1\" Super Retina XDR OLED, 2556×1179, ProMotion до 120 Гц" },
      { name: "Процесор", value: "Apple A17 Pro" },
      { name: "Вбудована пам'ять", value: "256 ГБ" },
      { name: "Основна камера", value: "48 Мп + 12 Мп ширококутна + 12 Мп телевік 3×" },
      { name: "Фронтальна камера", value: "12 Мп" },
      { name: "Автономність", value: "До 23 годин відео" },
      { name: "Роз'єм", value: "USB-C (USB 3)" },
      { name: "Захист", value: "IP68" },
      { name: "Вага", value: "187 г" },
    ],
  },
  {
    name: "Galaxy S24 Ultra",
    brand: "Samsung",
    category: "phones",
    price: 52999,
    images: gallery("galaxy-s24-ultra"),
    description:
      "Флагман Samsung з титановою рамкою, вбудованим стилусом S Pen і чотирма камерами, серед яких 200 Мп основна та телевік з 5× оптичним зумом.\n\nФункції Galaxy AI перекладають дзвінки в реальному часі, підсумовують нотатки і шукають будь-що на екрані обведенням. Антивідблискове покриття екрана помітне на вулиці в сонячний день.",
    specs: [
      { name: "Екран", value: "6,8\" Dynamic AMOLED 2X, 3120×1440, 1–120 Гц" },
      { name: "Процесор", value: "Snapdragon 8 Gen 3 for Galaxy" },
      { name: "Оперативна пам'ять", value: "12 ГБ" },
      { name: "Вбудована пам'ять", value: "512 ГБ" },
      { name: "Основна камера", value: "200 Мп + 12 Мп ширококутна + 10 Мп 3× + 50 Мп 5×" },
      { name: "Фронтальна камера", value: "12 Мп" },
      { name: "Акумулятор", value: "5000 мА·год, зарядка 45 Вт" },
      { name: "Стилус", value: "S Pen, вбудований" },
      { name: "Захист", value: "IP68" },
      { name: "Вага", value: "232 г" },
    ],
  },
  {
    name: "Google Pixel 8 Pro",
    brand: "Google",
    category: "phones",
    price: 34999,
    images: gallery("pixel-8-pro"),
    description:
      "Pixel для тих, хто знімає на телефон більше, ніж на фотоапарат. Обробка на чипі Tensor G3 витягує деталі в темряві, а «Найкращий кадр» збирає групове фото, де всі дивляться в камеру.\n\nGoogle обіцяє 7 років оновлень Android і безпеки. На задній панелі є термометр для вимірювання температури предметів.",
    specs: [
      { name: "Екран", value: "6,7\" LTPO OLED, 2992×1344, 1–120 Гц" },
      { name: "Процесор", value: "Google Tensor G3" },
      { name: "Оперативна пам'ять", value: "12 ГБ" },
      { name: "Вбудована пам'ять", value: "256 ГБ" },
      { name: "Основна камера", value: "50 Мп + 48 Мп ширококутна + 48 Мп телевік 5×" },
      { name: "Фронтальна камера", value: "10,5 Мп з автофокусом" },
      { name: "Акумулятор", value: "5050 мА·год" },
      { name: "Оновлення", value: "7 років" },
      { name: "Захист", value: "IP68" },
      { name: "Вага", value: "213 г" },
    ],
  },
  {
    name: "Xiaomi 14 Pro",
    brand: "Xiaomi",
    category: "phones",
    price: 36999,
    images: gallery("xiaomi-14-pro"),
    description:
      "Три 50-мегапіксельні камери з оптикою Leica. Основна має змінну діафрагму f/1.42–f/4.0: широка для нічних знімків, вузька для різкого пейзажу.\n\nДротова зарядка 120 Вт заповнює акумулятор приблизно за 20 хвилин, бездротова — 50 Вт. Екран з роздільністю 3200×1440 видає до 3000 ніт у піку.",
    specs: [
      { name: "Екран", value: "6,73\" LTPO AMOLED, 3200×1440, 1–120 Гц" },
      { name: "Процесор", value: "Snapdragon 8 Gen 3" },
      { name: "Оперативна пам'ять", value: "12 ГБ" },
      { name: "Вбудована пам'ять", value: "256 ГБ" },
      { name: "Основна камера", value: "50 Мп (f/1.42–4.0) + 50 Мп ширококутна + 50 Мп телевік 3,2×, Leica" },
      { name: "Акумулятор", value: "4880 мА·год, 120 Вт дротова, 50 Вт бездротова" },
      { name: "Захист", value: "IP68" },
      { name: "Вага", value: "223 г" },
    ],
  },
  {
    name: "OnePlus 12",
    brand: "OnePlus",
    category: "phones",
    price: 32999,
    images: gallery("oneplus-12"),
    description:
      "Найбільший акумулятор серед флагманів OnePlus і 16 ГБ оперативної пам'яті: десятки застосунків лишаються відкритими і не перезавантажуються.\n\nКамери налаштовані разом з Hasselblad, телевік 64 Мп добре знімає портрети. Зарядка SUPERVOOC 80 Вт, є і бездротова на 50 Вт.",
    specs: [
      { name: "Екран", value: "6,82\" LTPO AMOLED, 3168×1440, 1–120 Гц" },
      { name: "Процесор", value: "Snapdragon 8 Gen 3" },
      { name: "Оперативна пам'ять", value: "16 ГБ" },
      { name: "Вбудована пам'ять", value: "512 ГБ" },
      { name: "Основна камера", value: "50 Мп + 48 Мп ширококутна + 64 Мп телевік 3×, Hasselblad" },
      { name: "Фронтальна камера", value: "32 Мп" },
      { name: "Акумулятор", value: "5400 мА·год, 80 Вт дротова, 50 Вт бездротова" },
      { name: "Захист", value: "IP65" },
      { name: "Вага", value: "220 г" },
    ],
  },
  {
    name: "Sony Xperia 1 V",
    brand: "Sony",
    category: "phones",
    price: 49999,
    images: gallery("xperia-1-v"),
    description:
      "Телефон від виробника камер Alpha. Сенсор Exmor T з двошаровими пікселями дає менше шуму у сутінках, а телевік має справжній оптичний зум 85–125 мм.\n\n4K OLED-екран у пропорції 21:9 зручний для кіно і монтажу. Є рідкісні для флагманів речі: 3,5 мм роз'єм для навушників, слот microSD і фізична кнопка затвора.",
    specs: [
      { name: "Екран", value: "6,5\" 4K HDR OLED, 21:9, 120 Гц" },
      { name: "Процесор", value: "Snapdragon 8 Gen 2" },
      { name: "Оперативна пам'ять", value: "12 ГБ" },
      { name: "Вбудована пам'ять", value: "256 ГБ + microSD" },
      { name: "Основна камера", value: "48 Мп Exmor T + 12 Мп ширококутна + 12 Мп телевік 85–125 мм" },
      { name: "Аудіо", value: "Стереодинаміки спереду, роз'єм 3,5 мм" },
      { name: "Акумулятор", value: "5000 мА·год, 30 Вт" },
      { name: "Захист", value: "IP65/IP68" },
      { name: "Вага", value: "187 г" },
    ],
  },
  {
    name: "ROG Phone 8 Pro",
    brand: "Asus",
    category: "phones",
    price: 54999,
    images: gallery("rog-phone-8-pro"),
    description:
      "Ігровий смартфон, який уперше виглядає як звичайний флагман: тонший корпус і захист IP68. Екран 165 Гц і ультразвукові кнопки AirTrigger на рамці працюють як курки геймпада.\n\nНа задній панелі — LED-матриця AniMe Vision для сповіщень і анімацій. 24 ГБ оперативної і 1 ТБ вбудованої пам'яті вистачить на всю бібліотеку ігор.",
    specs: [
      { name: "Екран", value: "6,78\" LTPO AMOLED, 2400×1080, 1–165 Гц" },
      { name: "Процесор", value: "Snapdragon 8 Gen 3" },
      { name: "Оперативна пам'ять", value: "24 ГБ" },
      { name: "Вбудована пам'ять", value: "1 ТБ" },
      { name: "Основна камера", value: "50 Мп зі стабілізацією підвісом + 13 Мп ширококутна + 32 Мп телевік 3×" },
      { name: "Акумулятор", value: "5500 мА·год, 65 Вт" },
      { name: "Охолодження", value: "GameCool 8" },
      { name: "Захист", value: "IP68" },
      { name: "Вага", value: "225 г" },
    ],
  },
  {
    name: "iPhone 13",
    brand: "Apple",
    category: "phones",
    price: 24999,
    images: gallery("iphone-13"),
    description:
      "Найдоступніший спосіб перейти на iPhone. Чип A15 Bionic досі впевнено справляється з усіма застосунками, а оновлення iOS для нього виходитимуть ще кілька років.\n\nДвокамерна система з кінематографічним режимом і нічними знімками, корпус з керамічним щитом спереду та захистом IP68.",
    specs: [
      { name: "Екран", value: "6,1\" Super Retina XDR OLED, 2532×1170" },
      { name: "Процесор", value: "Apple A15 Bionic" },
      { name: "Вбудована пам'ять", value: "128 ГБ" },
      { name: "Основна камера", value: "12 Мп + 12 Мп ширококутна" },
      { name: "Фронтальна камера", value: "12 Мп" },
      { name: "Автономність", value: "До 19 годин відео" },
      { name: "Роз'єм", value: "Lightning" },
      { name: "Захист", value: "IP68" },
      { name: "Вага", value: "173 г" },
    ],
  },
  {
    name: "MacBook Pro 14",
    brand: "Apple",
    category: "laptops",
    price: 89999,
    images: gallery("macbook-pro-14"),
    description:
      "Робочий ноутбук для монтажу, 3D і розробки. Чип M3 Pro з 11-ядерним процесором і 14-ядерною графікою, при цьому до 18 годин автономності і майже беззвучна робота.\n\nЕкран Liquid Retina XDR видає до 1600 ніт у HDR. Портів вистачає без перехідників: три Thunderbolt 4, HDMI, кардрідер SDXC і MagSafe 3.",
    specs: [
      { name: "Екран", value: "14,2\" Liquid Retina XDR, 3024×1964, до 120 Гц" },
      { name: "Процесор", value: "Apple M3 Pro (11 ядер CPU, 14 ядер GPU)" },
      { name: "Оперативна пам'ять", value: "18 ГБ" },
      { name: "Накопичувач", value: "512 ГБ SSD" },
      { name: "Автономність", value: "До 18 годин" },
      { name: "Порти", value: "3× Thunderbolt 4, HDMI, SDXC, MagSafe 3, 3,5 мм" },
      { name: "ОС", value: "macOS" },
      { name: "Вага", value: "1,61 кг" },
    ],
  },
  {
    name: "Sony WH-1000XM5",
    brand: "Sony",
    category: "audio",
    price: 13999,
    images: gallery("sony-wh-1000xm5"),
    description:
      "Повнорозмірні навушники з одним з найкращих шумозаглушень на ринку: вісім мікрофонів і два процесори прибирають гул літака і метро.\n\nДо 30 годин роботи з увімкненим ANC, 3 хвилини зарядки дають 3 години музики. Підтримують LDAC і одночасне підключення до двох пристроїв.",
    specs: [
      { name: "Тип", value: "Повнорозмірні, закриті" },
      { name: "Шумозаглушення", value: "Активне, 8 мікрофонів, процесори QN1 і V1" },
      { name: "Динаміки", value: "30 мм" },
      { name: "Автономність", value: "До 30 годин з ANC" },
      { name: "Швидка зарядка", value: "3 хв → 3 години відтворення" },
      { name: "Підключення", value: "Bluetooth 5.2, LDAC, multipoint, 3,5 мм" },
      { name: "Вага", value: "250 г" },
    ],
  },
  {
    name: "AirPods Pro (2nd gen)",
    brand: "Apple",
    category: "audio",
    price: 9999,
    images: gallery("airpods-pro-2"),
    description:
      "Чип H2 глушить удвічі більше шуму, ніж перші AirPods Pro. Адаптивний режим сам змішує шумозаглушення і прозорість залежно від того, що відбувається довкола.\n\nКейс з USB-C, динаміком для пошуку через «Локатор» і бездротовою зарядкою MagSafe. Персоналізоване просторове аудіо з відстеженням руху голови.",
    specs: [
      { name: "Тип", value: "Внутрішньоканальні, TWS" },
      { name: "Чип", value: "Apple H2" },
      { name: "Шумозаглушення", value: "Активне + адаптивний режим" },
      { name: "Автономність", value: "До 6 годин, до 30 годин з кейсом" },
      { name: "Кейс", value: "USB-C, MagSafe, динамік для пошуку" },
      { name: "Захист", value: "IP54 (навушники і кейс)" },
    ],
  },
  {
    name: "Galaxy Buds2 Pro",
    brand: "Samsung",
    category: "audio",
    price: 6999,
    images: gallery("galaxy-buds2-pro"),
    description:
      "Компактні навушники для власників Galaxy: зі смартфонами Samsung грають 24-бітний Hi-Fi звук і підтримують 360 Audio з відстеженням голови.\n\nІнтелектуальне ANC саме вмикає режим прозорості, коли ви починаєте говорити. Захист IPX7 витримує піт на тренуванні і дощ.",
    specs: [
      { name: "Тип", value: "Внутрішньоканальні, TWS" },
      { name: "Звук", value: "24 біт Hi-Fi (зі смартфонами Galaxy), 360 Audio" },
      { name: "Шумозаглушення", value: "Активне, інтелектуальне" },
      { name: "Автономність", value: "До 5 годин з ANC, до 18 годин з кейсом" },
      { name: "Підключення", value: "Bluetooth 5.3" },
      { name: "Захист", value: "IPX7" },
      { name: "Вага навушника", value: "5,5 г" },
    ],
  },
  {
    name: "Pixel Buds Pro",
    brand: "Google",
    category: "audio",
    price: 7499,
    images: gallery("pixel-buds-pro"),
    description:
      "Найдовша автономність у цьому списку: до 11 годин музики без ANC і до 31 години з кейсом. Шумозаглушення Silent Seal підлаштовується під форму вуха.\n\nПеремикаються між телефоном і ноутбуком автоматично, а з Pixel вміють перекладати мову співрозмовника в реальному часі.",
    specs: [
      { name: "Тип", value: "Внутрішньоканальні, TWS" },
      { name: "Шумозаглушення", value: "Активне, Silent Seal" },
      { name: "Автономність", value: "До 11 годин (7 з ANC), до 31 години з кейсом" },
      { name: "Кейс", value: "USB-C, бездротова зарядка" },
      { name: "Підключення", value: "Bluetooth, multipoint" },
      { name: "Захист", value: "IPX4 (навушники), IPX2 (кейс)" },
    ],
  },
  {
    name: "MacBook Air M3",
    brand: "Apple",
    category: "laptops",
    price: 46999,
    images: gallery("macbook-air-m3"),
    description:
      "Тонкий і тихий ноутбук без вентилятора, якого вистачає на навчання, офіс і фоторедагування. Чип M3 працює до 18 годин від батареї.\n\nУперше в MacBook Air можна підключити два зовнішні монітори при закритій кришці. Вага 1,24 кг.",
    specs: [
      { name: "Екран", value: "13,6\" Liquid Retina, 2560×1664, 500 ніт" },
      { name: "Процесор", value: "Apple M3 (8 ядер CPU, 8 ядер GPU)" },
      { name: "Оперативна пам'ять", value: "8 ГБ" },
      { name: "Накопичувач", value: "256 ГБ SSD" },
      { name: "Автономність", value: "До 18 годин" },
      { name: "Порти", value: "2× Thunderbolt / USB 4, MagSafe 3, 3,5 мм" },
      { name: "Охолодження", value: "Пасивне, без вентилятора" },
      { name: "Вага", value: "1,24 кг" },
    ],
  },
  {
    name: "Galaxy Book4 Pro",
    brand: "Samsung",
    category: "laptops",
    price: 59999,
    images: gallery("galaxy-book4-pro"),
    description:
      "Легкий 14-дюймовий ноутбук з сенсорним AMOLED-екраном 120 Гц і процесором Intel Core Ultra з вбудованим нейроблоком для AI-функцій.\n\nЗ телефоном Galaxy працює як одна система: спільний буфер обміну, дзвінки і повідомлення на ноутбуці, телефон як вебкамера.",
    specs: [
      { name: "Екран", value: "14\" Dynamic AMOLED 2X, 2880×1800, 120 Гц, сенсорний" },
      { name: "Процесор", value: "Intel Core Ultra 7 155H" },
      { name: "Відеокарта", value: "Intel Arc (вбудована)" },
      { name: "Оперативна пам'ять", value: "16 ГБ LPDDR5X" },
      { name: "Накопичувач", value: "512 ГБ SSD" },
      { name: "Акумулятор", value: "63 Вт·год" },
      { name: "ОС", value: "Windows 11 Home" },
      { name: "Вага", value: "1,23 кг" },
    ],
  },
  {
    name: "ROG Zephyrus G14",
    brand: "Asus",
    category: "laptops",
    price: 74999,
    images: gallery("rog-zephyrus-g14"),
    description:
      "Ігровий ноутбук, який можна носити щодня: алюмінієвий корпус, 1,5 кг і RTX 4060 всередині. Тягне сучасні ігри на високих налаштуваннях у рідній роздільності.\n\nOLED-екран 3K з частотою 120 Гц і заводським калібруванням підходить і для роботи з кольором.",
    specs: [
      { name: "Екран", value: "14\" ROG Nebula OLED, 2880×1800, 120 Гц" },
      { name: "Процесор", value: "AMD Ryzen 9 8945HS" },
      { name: "Відеокарта", value: "NVIDIA GeForce RTX 4060, 8 ГБ" },
      { name: "Оперативна пам'ять", value: "16 ГБ LPDDR5X" },
      { name: "Накопичувач", value: "1 ТБ SSD" },
      { name: "Акумулятор", value: "73 Вт·год" },
      { name: "ОС", value: "Windows 11 Home" },
      { name: "Вага", value: "1,5 кг" },
    ],
  },
  {
    name: "Xiaomi 14",
    brand: "Xiaomi",
    category: "phones",
    price: 29999,
    images: gallery("xiaomi-14"),
    description:
      "Флагман, який зручно тримати однією рукою: екран 6,36\", при цьому всередині той самий Snapdragon 8 Gen 3, що й у великих моделях.\n\nТри камери Leica по 50 Мп, зокрема телевік 2,6× для портретів. Зарядка 90 Вт дротова і 50 Вт бездротова.",
    specs: [
      { name: "Екран", value: "6,36\" AMOLED, 2670×1200, 1–120 Гц" },
      { name: "Процесор", value: "Snapdragon 8 Gen 3" },
      { name: "Оперативна пам'ять", value: "12 ГБ" },
      { name: "Вбудована пам'ять", value: "256 ГБ" },
      { name: "Основна камера", value: "50 Мп + 50 Мп ширококутна + 50 Мп телевік 2,6×, Leica" },
      { name: "Фронтальна камера", value: "32 Мп" },
      { name: "Акумулятор", value: "4610 мА·год, 90 Вт дротова, 50 Вт бездротова" },
      { name: "Захист", value: "IP68" },
      { name: "Вага", value: "193 г" },
    ],
  },
  {
    name: "OnePlus 12R",
    brand: "OnePlus",
    category: "phones",
    price: 19999,
    images: gallery("oneplus-12r"),
    description:
      "Минулорічний флагманський Snapdragon 8 Gen 2 за ціною середнього класу. Яскравий екран 120 Гц і акумулятор 5500 мА·год, якого вистачає на два дні помірного використання.\n\nЗарядка 100 Вт заповнює батарею приблизно за пів години.",
    specs: [
      { name: "Екран", value: "6,78\" LTPO AMOLED, 2780×1264, 1–120 Гц" },
      { name: "Процесор", value: "Snapdragon 8 Gen 2" },
      { name: "Оперативна пам'ять", value: "8 ГБ" },
      { name: "Вбудована пам'ять", value: "128 ГБ" },
      { name: "Основна камера", value: "50 Мп + 8 Мп ширококутна + 2 Мп макро" },
      { name: "Фронтальна камера", value: "16 Мп" },
      { name: "Акумулятор", value: "5500 мА·год, 100 Вт" },
      { name: "Захист", value: "IP64" },
      { name: "Вага", value: "207 г" },
    ],
  },
];
