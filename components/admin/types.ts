export interface BrandItem {
  id: string;
  name: string;
  slug: string;
  tagline?: string | null;
  badge?: string | null;
  icon?: string | null;
  color?: string | null;
  order: number;
  isActive: boolean;
}

export interface AdminOrder {
  id: string;
  orderNumber: string;
  totalAmount: number;
  subtotal?: number;
  discountAmount?: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  paymentSlipUrl?: string | null;
  trackingNumber?: string | null;
  courier?: string | null;
  shippingAddress: string;
  note?: string | null;
  createdAt: string;
  user?: { name?: string | null; email: string };
  items?: Array<{ id: string; name: string; quantity: number; price: number }>;
}

export interface CouponItem {
  id: string;
  code: string;
  type: string;
  value: number;
  minPurchase: number;
  maxUses?: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt?: string | null;
  createdAt: string;
}

export interface UserItem {
  id: string;
  name?: string | null;
  email: string;
  role: string;
  createdAt: string;
  _count?: { orders: number; reviews: number };
}

export interface AdminReviewItem {
  id: string;
  rating: number;
  title?: string | null;
  body: string;
  createdAt: string;
  user: { name?: string | null; email: string; image?: string | null };
  product: { name: string; slug: string };
}

export interface RawAdminProduct {
  id: string;
  slug: string;
  name: string;
  brand: string;
  model: string;
  description: string;
  price: number;
  salePrice?: number | null;
  saleEndsAt?: string | null;
  stock: number;
  sold: number;
  featured: boolean;
  isActive: boolean;
  cpu?: string | null;
  gpu?: string | null;
  ram?: string | null;
  storage?: string | null;
  display?: string | null;
  battery?: string | null;
  weight?: string | null;
  os?: string | null;
  connectivity?: string | null;
  perfGaming: number;
  perfBattery: number;
  perfPortable: number;
  perfCooling: number;
  perfValue: number;
  category?: { slug: string; name: string };
  images?: Array<{ id: string; url: string; order: number }>;
  reviews?: Array<{ id: string }>;
}
