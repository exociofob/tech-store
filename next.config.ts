import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    // AVIF заметно легче WebP; браузеры без поддержки получат WebP
    formats: ["image/avif", "image/webp"],
    // Фото товаров не меняются по одному адресу — оптимизированные копии храним месяц
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
};

export default nextConfig;
