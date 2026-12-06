import { create } from "zustand";

export interface WishlistItem {
  id: string;
  slug: string;
  name: string;
  brand: string;
  price: number;
  originalPrice?: number;
  image: string;
  addedAt: number;
}

interface WishlistStore {
  items: WishlistItem[];
  addItem: (item: Omit<WishlistItem, "addedAt">) => void;
  removeItem: (id: string) => void;
  toggleItem: (item: Omit<WishlistItem, "addedAt">) => void;
  isInWishlist: (id: string) => boolean;
  clearWishlist: () => void;
  resetWishlist: () => void;
  getTotalItems: () => number;
}

export const useWishlistStore = create<WishlistStore>()((set, get) => ({
  items: [],

  addItem: (item) => {
    const currentItems = get().items;
    if (currentItems.some((i) => i.id === item.id)) return;
    set({ items: [...currentItems, { ...item, addedAt: Date.now() }] });
  },

  removeItem: (id) => {
    set({ items: get().items.filter((i) => i.id !== id) });
  },

  toggleItem: (item) => {
    const currentItems = get().items;
    const updated = currentItems.some((i) => i.id === item.id)
      ? currentItems.filter((i) => i.id !== item.id)
      : [...currentItems, { ...item, addedAt: Date.now() }];
    set({ items: updated });
  },

  isInWishlist: (id) => {
    return get().items.some((i) => i.id === id);
  },

  clearWishlist: () => {
    set({ items: [] });
  },

  resetWishlist: () => {
    set({ items: [] });
  },

  getTotalItems: () => {
    return get().items.length;
  },
}));
