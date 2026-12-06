"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Heart, ShoppingCart, Trash2, ArrowRight } from "lucide-react";
import { useWishlistStore } from "@/lib/wishlist-store";
import { useCartStore } from "@/lib/cart-store";
import { ProductData } from "@/lib/products-data";
import { formatPrice } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { AdminViewOnlyNotice } from "@/components/admin/AdminViewOnlyNotice";
import { toast } from "sonner";

export default function WishlistPage() {
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const { data: session, status } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "ADMIN";
  const { items: rawItems, removeItem, clearWishlist } = useWishlistStore();
  const items = mounted && status === "authenticated" ? rawItems : [];
  const addCartItem = useCartStore((state) => state.addItem);
  const [dbProducts, setDbProducts] = useState<ProductData[]>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    fetch("/api/products", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data)) {
          setDbProducts(data.data);
        }
      })
      .catch(() => {});
  }, []);

  const handleAddToCart = async (item: (typeof items)[0]) => {
    if (status !== "authenticated") {
      toast.error("กรุณาเข้าสู่ระบบก่อนเพิ่มสินค้าลงตะกร้า");
      router.push("/login?callbackUrl=/wishlist");
      return;
    }
    const product = dbProducts.find((p) => p.id === item.id);
    if (product && !product.inStock) {
      toast.error(`"${item.name}" หมดสต็อกชั่วคราว`);
      return;
    }
    const res = await addCartItem({
      id: `${item.id}-base`,
      productId: item.id,
      name: item.name,
      slug: item.slug,
      price: product?.price ?? item.price,
      originalPrice: product?.originalPrice ?? item.originalPrice,
      image: product?.images[0] || item.image,
      stock: product?.stockCount ?? 1,
    });
    if (res.status === 401) {
      toast.error(res.error || "กรุณาเข้าสู่ระบบก่อนเพิ่มสินค้าลงตะกร้า");
      router.push("/login?callbackUrl=/wishlist");
      return;
    }
    if (!res.ok) {
      toast.error(res.error || "ไม่สามารถเพิ่มสินค้าลงตะกร้าได้");
      return;
    }
    toast.success(`เพิ่ม "${item.name}" ลงตะกร้าแล้ว`);
  };

  if (isAdmin) {
    return <AdminViewOnlyNotice featureLabel="รายการโปรด" />;
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400">
            <Heart className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white font-display">รายการโปรด</h1>
            <p className="text-xs text-zinc-400">
              {items.length > 0 ? `${items.length} สินค้าที่บันทึกไว้` : "ยังไม่มีสินค้าในรายการโปรด"}
            </p>
          </div>
        </div>

        {items.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearWishlist}
            className="text-zinc-400 hover:text-red-400 text-xs"
          >
            ล้างทั้งหมด
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="p-14 rounded-xl bg-[#131318] border border-zinc-800 text-center space-y-4">
          <Heart className="w-10 h-10 text-zinc-600 mx-auto" />
          <p className="text-base font-bold text-white">ยังไม่มีสินค้าในรายการโปรด</p>
          <Link href="/products">
            <Button variant="default" size="sm" className="gap-1.5">
              <span>ไปดูแค็ตตาล็อกสินค้า</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => {
            const live = dbProducts.find((p) => p.id === item.id);
            const inStock = live ? live.inStock : true;
            return (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-[#131318] border border-zinc-800 flex flex-col justify-between gap-4"
              >
                <div>
                  <Link
                    href={`/products/${item.slug}`}
                    className="aspect-[4/3] rounded-lg bg-[#0b0b0e] border border-zinc-800 p-4 flex items-center justify-center mb-3"
                  >
                    <img
                      src={live?.images[0] || item.image}
                      alt={item.name}
                      className="max-h-full max-w-full object-contain"
                    />
                  </Link>
                  <div className="text-[11px] font-mono text-orange-400 uppercase">
                    {item.brand}
                  </div>
                  <Link
                    href={`/products/${item.slug}`}
                    className="text-sm font-bold text-white hover:text-orange-400 block truncate mt-0.5"
                  >
                    {item.name}
                  </Link>
                  <div className="text-base font-bold text-orange-400 font-mono mt-1">
                    {formatPrice(live?.price ?? item.price)}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-zinc-800">
                  <Button
                    size="sm"
                    variant={inStock ? "default" : "secondary"}
                    disabled={!inStock}
                    onClick={() => handleAddToCart(item)}
                    className="flex-1 gap-1.5 text-xs"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>{inStock ? "ใส่ตะกร้า" : "หมดสต็อก"}</span>
                  </Button>
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={() => removeItem(item.id)}
                    className="text-zinc-400 hover:text-red-400"
                    title="ลบออก"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
