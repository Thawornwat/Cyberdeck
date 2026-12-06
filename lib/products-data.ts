export interface ProductData {
  id: string;
  name: string;
  slug: string;
  brand: string;
  model?: string;
  category: string;
  badge?: string;
  featured?: boolean;
  isActive?: boolean;
  price: number;
  originalPrice?: number;
  rawPrice?: number;
  rawSalePrice?: number | null;
  saleEndsAt?: string | null;
  rating: number;
  reviewsCount: number;
  inStock: boolean;
  stockCount: number;
  images: string[];
  shortDescription: string;
  description: string;
  highlights: string[];
  specs: {
    processor: string;
    gpu: string;
    ram: string;
    storage: string;
    display: string;
    battery: string;
    weight: string;
    os: string;
    ports: string;
  };
  benchmark: {
    cyberpunk2077Fps: number;
    eldenRingFps: number;
    batteryHours: number;
    weightGrams: number;
    screenNits: number;
  };
  options?: {
    storage?: { label: string; priceOffset: number }[];
    colors?: string[];
  };
  sold?: number;
  perfGaming: number;
  perfBattery: number;
  perfPortable: number;
  perfCooling: number;
  perfValue: number;
  createdAt?: string | Date;
}
