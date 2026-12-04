/** Товар в виде, удобном для витрины на главной (сериализуется в клиентские компоненты). */
export type HomeProduct = {
  id: string;
  name: string;
  price: number;
  image: string | null;
  brand: string;
  brandId: string;
  category: string;
  categoryId: string;
  /** Короткая строка характеристик: «6,1" OLED · Apple A17 Pro» */
  spec: string;
  rating: number;
  reviews: number;
  sold: number;
  inStock: boolean;
};

export type HomeBadge = { label: string; tone: "blue" | "pink" | "purple" | "zinc" };
