"use client";

import React, { useEffect, useRef } from "react";
import { SessionProvider, useSession } from "next-auth/react";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { Toaster } from "sonner";
import { useCartStore } from "@/lib/cart-store";
import { useWishlistStore } from "@/lib/wishlist-store";

function AccountStoreSync() {
  const { data: session, status } = useSession();
  const lastUserKeyRef = useRef<string | null>(null);

  useEffect(() => {
    try {
      localStorage.removeItem("handheld-cart-storage");
      localStorage.removeItem("cyberdeck-cart-v3");
      localStorage.removeItem("cyberdeck-wishlist");
      localStorage.removeItem("cyberdeck-wishlist-v3");
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (status === "loading") return;

    if (status === "authenticated" && session?.user) {
      const userRole = (session.user as { role?: string } | undefined)?.role;
      const userKey = session.user.id || session.user.email || "";
      if (userRole === "ADMIN") {
        lastUserKeyRef.current = userKey;
        useCartStore.getState().resetLocalCart();
        useWishlistStore.getState().resetWishlist();
        return;
      }
      if (lastUserKeyRef.current !== userKey) {
        if (lastUserKeyRef.current !== null) {
          useWishlistStore.getState().resetWishlist();
        }
        lastUserKeyRef.current = userKey;
        useCartStore.getState().fetchCart();
      }
    } else {
      lastUserKeyRef.current = null;
      useCartStore.getState().resetLocalCart();
      useWishlistStore.getState().resetWishlist();
    }
  }, [status, session?.user]);

  return null;
}

export function ClientProviders({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AccountStoreSync />
      {children}
      <CartDrawer />
      <Toaster
        position="top-right"
        theme="dark"
        richColors
        toastOptions={{
          style: {
            background: "#131318",
            borderColor: "#27272a",
            color: "#fafafa",
          },
        }}
      />
    </SessionProvider>
  );
}
