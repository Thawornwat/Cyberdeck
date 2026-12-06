export function isSafeImageUrl(raw: unknown): boolean {
  if (typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1000) return false;
  if (trimmed.startsWith("/")) {
    return !trimmed.startsWith("//");
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function buildSafeSlug(raw: string, fallbackPrefix: string): string {
  const clean = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return clean || `${fallbackPrefix}-${Date.now().toString(36)}`;
}

export function parseSaleEndsAt(raw: unknown): Date | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const d = new Date(trimmed);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function resolveEffectivePricing(
  rawPrice: number,
  rawSalePrice: number | null | undefined,
  saleEndsAt: Date | string | null | undefined
) {
  const regularPrice = Number(rawPrice);
  const promotionalPrice = rawSalePrice ? Number(rawSalePrice) : null;
  const saleEndMs = saleEndsAt ? new Date(saleEndsAt).getTime() : null;
  const notExpired = saleEndMs === null || (!Number.isNaN(saleEndMs) && saleEndMs > Date.now());
  const hasDiscount =
    promotionalPrice !== null &&
    promotionalPrice > 0 &&
    promotionalPrice < regularPrice &&
    notExpired;

  return {
    regularPrice,
    promotionalPrice,
    hasDiscount,
    sellingPrice: hasDiscount ? promotionalPrice! : regularPrice,
    originalPrice: hasDiscount ? regularPrice : undefined,
    saleEndsAtIso:
      saleEndsAt && !Number.isNaN(new Date(saleEndsAt).getTime())
        ? new Date(saleEndsAt).toISOString()
        : null,
  };
}

export function getRemainingTimeParts(
  targetIso: string | null | undefined,
  nowMs: number = Date.now()
) {
  if (!targetIso) return null;
  const endMs = new Date(targetIso).getTime();
  if (Number.isNaN(endMs)) return null;

  const diffSec = Math.max(0, Math.floor((endMs - nowMs) / 1000));
  const expired = endMs <= nowMs;
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;
  const totalHours = Math.floor(diffSec / 3600);

  return {
    expired,
    diffSec,
    days,
    hours,
    minutes,
    seconds,
    totalHours,
    hh: String(totalHours).padStart(2, "0"),
    mm: String(minutes).padStart(2, "0"),
    ss: String(seconds).padStart(2, "0"),
    label: expired
      ? "หมดเวลาโปรโมชั่น"
      : days > 0
      ? `${days} วัน ${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
      : `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`,
  };
}

export function formatDbProduct(p: any) {
  const {
    regularPrice,
    promotionalPrice,
    sellingPrice,
    originalPrice,
    saleEndsAtIso,
  } = resolveEffectivePricing(p.price, p.salePrice, p.saleEndsAt);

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
    saleEndsAt: saleEndsAtIso,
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
