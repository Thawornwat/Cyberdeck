export function formatDbProduct(p: any) {
  const regularPrice = Number(p.price);
  const promotionalPrice = p.salePrice ? Number(p.salePrice) : null;
  const hasDiscount =
    promotionalPrice !== null &&
    promotionalPrice > 0 &&
    promotionalPrice < regularPrice;

  const sellingPrice = hasDiscount ? promotionalPrice : regularPrice;
  const originalPrice = hasDiscount ? regularPrice : undefined;

  const reviews = Array.isArray(p.reviews) ? p.reviews : [];
  const reviewsCount = reviews.length;
  const rating =
    reviewsCount > 0
      ? Math.round(
          (reviews.reduce((sum: number, r: any) => sum + (Number(r.rating) || 0), 0) /
            reviewsCount) *
            10
        ) / 10
      : 0;

  const perfGaming = p.perfGaming ?? 0;
  const perfBattery = p.perfBattery ?? 0;
  const perfPortable = p.perfPortable ?? 0;
  const perfCooling = p.perfCooling ?? 0;
  const perfValue = p.perfValue ?? 0;

  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    brand: p.brand || "CYBERDECK",
    model: p.model || "",
    category: p.category?.slug || "handheld",
    featured: Boolean(p.featured),
    isActive: p.isActive !== undefined ? Boolean(p.isActive) : true,
    badge: p.featured ? "แนะนำ" : undefined,
    price: sellingPrice,
    originalPrice,
    rawPrice: regularPrice,
    rawSalePrice: promotionalPrice,
    inStock: (p.stock || 0) > 0,
    stockCount: p.stock || 0,
    sold: p.sold || 0,
    rating,
    reviewsCount,
    shortDescription: p.description?.slice(0, 120) || "",
    description: p.description || "",
    highlights: [p.cpu, p.display, p.ram, p.battery].filter(Boolean) as string[],
    images:
      p.images && p.images.length > 0
        ? p.images.map((img: any) => img.url)
        : ["/logo.png"],
    specs: {
      processor: p.cpu || "-",
      gpu: p.gpu || "-",
      ram: p.ram || "-",
      storage: p.storage || "-",
      display: p.display || "-",
      battery: p.battery || "-",
      weight: p.weight || "-",
      os: p.os || "Windows 11",
      ports: p.connectivity || "USB-C, 3.5mm Jack",
    },
    perfGaming,
    perfBattery,
    perfPortable,
    perfCooling,
    perfValue,
    benchmark: {
      cyberpunk2077Fps: perfGaming,
      eldenRingFps: perfCooling,
      batteryHours: perfBattery,
      weightGrams: parseInt(p.weight || "650") || 650,
      screenNits: 500,
    },
    options: {
      storage: p.storage ? [{ label: p.storage, priceOffset: 0 }] : undefined,
      colors: [],
    },
    createdAt: p.createdAt
      ? new Date(p.createdAt).toISOString()
      : new Date().toISOString(),
  };
}
