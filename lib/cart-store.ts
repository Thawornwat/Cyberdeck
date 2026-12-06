import { create } from "zustand";

export interface CartItemType {
  id: string;
  productId: string;
  name: string;
  slug: string;
  price: number;
  originalPrice?: number;
  image: string;
  storageOption?: string;
  ramOption?: string;
  colorOption?: string;
  quantity: number;
  stock: number;
}

interface AddItemResult {
  ok: boolean;
  status?: number;
  error?: string;
}

interface CartStore {
  items: CartItemType[];
  isLoading: boolean;
  isOpen: boolean;
  couponCode: string | null;
  discountAmount: number;
  fetchCart: () => Promise<void>;
  resetLocalCart: () => void;
  addItem: (
    item: Omit<CartItemType, "quantity">,
    quantity?: number
  ) => Promise<AddItemResult>;
  removeItem: (productId: string) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  clearCart: () => Promise<void>;
  setIsOpen: (isOpen: boolean) => void;
  applyCoupon: (code: string, discount: number) => void;
  removeCoupon: () => void;
  getTotalItems: () => number;
  getSubtotal: () => number;
  getTotalPrice: () => number;
}

export const useCartStore = create<CartStore>()((set, get) => ({
  items: [],
  isLoading: false,
  isOpen: false,
  couponCode: null,
  discountAmount: 0,

  fetchCart: async () => {
    set({ isLoading: true });
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.status === 401) {
        set({ items: [], couponCode: null, discountAmount: 0, isLoading: false });
        return;
      }
      if (res.ok) {
        const data = await res.json();
        set({ items: Array.isArray(data.items) ? data.items : [], isLoading: false });
        return;
      }
    } catch {
      // Ignore fetch failure
    }
    set({ isLoading: false });
  },

  resetLocalCart: () => {
    set({
      items: [],
      isOpen: false,
      couponCode: null,
      discountAmount: 0,
      isLoading: false,
    });
  },

  addItem: async (item, quantity = 1) => {
    if (item.stock <= 0) {
      return { ok: false, error: "สินค้าหมดสต็อกชั่วคราว" };
    }

    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: item.productId,
          quantity,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        return {
          ok: false,
          status: 401,
          error: data.error || "กรุณาเข้าสู่ระบบหรือสมัครสมาชิกก่อนเพิ่มสินค้าลงตะกร้า",
        };
      }

      if (!res.ok) {
        return {
          ok: false,
          status: res.status,
          error: data.error || "ไม่สามารถเพิ่มสินค้าลงตะกร้าได้",
        };
      }

      set({
        items: Array.isArray(data.items) ? data.items : [],
        isOpen: true,
      });
      return { ok: true };
    } catch {
      return { ok: false, error: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้" };
    }
  },

  removeItem: async (productId) => {
    const prev = get().items;
    set({ items: prev.filter((i) => i.productId !== productId) });
    try {
      const res = await fetch(
        `/api/cart?productId=${encodeURIComponent(productId)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        const data = await res.json();
        set({ items: Array.isArray(data.items) ? data.items : [] });
      }
    } catch {
      set({ items: prev });
    }
  },

  updateQuantity: async (productId, quantity) => {
    if (quantity <= 0) {
      await get().removeItem(productId);
      return;
    }
    try {
      const res = await fetch("/api/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity }),
      });
      if (res.ok) {
        const data = await res.json();
        set({ items: Array.isArray(data.items) ? data.items : [] });
      }
    } catch {
      // Keep current items
    }
  },

  clearCart: async () => {
    set({ items: [], couponCode: null, discountAmount: 0 });
    try {
      await fetch("/api/cart", { method: "DELETE" });
    } catch {
      // Ignore network failure
    }
  },

  setIsOpen: (isOpen) => set({ isOpen }),

  applyCoupon: (code, discount) => {
    set({ couponCode: code, discountAmount: discount });
  },

  removeCoupon: () => {
    set({ couponCode: null, discountAmount: 0 });
  },

  getTotalItems: () => {
    return get().items.reduce((total, item) => total + item.quantity, 0);
  },

  getSubtotal: () => {
    return get().items.reduce(
      (total, item) => total + item.price * item.quantity,
      0
    );
  },

  getTotalPrice: () => {
    const subtotal = get().getSubtotal();
    const discount = get().discountAmount;
    return Math.max(0, subtotal - discount);
  },
}));
