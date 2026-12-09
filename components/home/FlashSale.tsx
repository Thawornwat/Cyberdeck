"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Flame, Clock, ShoppingCart, ArrowRight } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { getRemainingTimeParts } from "@/lib/product-helpers";
import { useCartStore } from "@/lib/cart-store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { ProductData } from "@/lib/products-data";

export function FlashSale() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "ADMIN";
  const [deals, setDeals] = useState<ProductData[]>([]);
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const addItem = useCartStore((state) => state.addItem);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/products", { cache: "no-store" });
        const data = await res.json();
        if (data.success && Array.isArray(data.data)) {
          const discounted = data.data.filter(
            (p: ProductData) => p.originalPrice && p.originalPrice > p.price
          );
          setDeals(discounted.slice(0, 4));
        }
      } catch (err) {
        console.error("Failed to load deals:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  useEffect(() => {
    setNowMs(Date.now());
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const activeDeals = deals.filter((p) => {
    if (!p.saleEndsAt || nowMs === null) return true;
    const endMs = new Date(p.saleEndsAt).getTime();
    return Number.isNaN(endMs) || endMs > nowMs;
  });

  if (!loading && activeDeals.length === 0) {
    return null;
  }

  const nearestSaleEndsAt = activeDeals
    .map((p) => p.saleEndsAt)
    .filter((d): d is string => Boolean(d))
    .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())[0];

  const headerCountdown =
    nearestSaleEndsAt && nowMs !== null
      ? getRemainingTimeParts(nearestSaleEndsAt, nowMs)
      : null;

  const hours = headerCountdown ? headerCountdown.hh : "--";
  const minutes = headerCountdown ? headerCountdown.mm : "--";
  const seconds = headerCountdown ? headerCountdown.ss : "--";

  const handleAdd = async (p: ProductData) => {
    if (isAdmin) {
      toast.info("บัญชี Admin สามารถดูสินค้าได้อย่างเดียว ไม่สามารถสั่งซื้อได้");
      return;
    }
    if (status !== "authenticated") {
      toast.error("กรุณาเข้าสู่ระบบหรือสมัครสมาชิกก่อนเพิ่มสินค้าลงตะกร้า");
      router.push("/login?callbackUrl=/");
      return;
    }
    if (!p.inStock) {
      toast.error("สินค้าหมดชั่วคราว");
      return;
    }
    const res = await addItem({
      id: `${p.id}-${p.options?.storage?.[0]?.label || "base"}`,
      productId: p.id,
      name: p.name,
      slug: p.slug,
      price: p.price,
      originalPrice: p.originalPrice,
      image: p.images[0] || "",
      stock: p.stockCount,
      storageOption: p.options?.storage?.[0]?.label,
    });
    if (res.status === 401) {
      toast.error(res.error || "กรุณาเข้าสู่ระบบก่อนเพิ่มสินค้าลงตะกร้า");
      router.push("/login?callbackUrl=/");
      return;
    }
    if (!res.ok) {
      toast.error(res.error || "ไม่สามารถเพิ่มสินค้าลงตะกร้าได้");
      return;
    }
    toast.success(`เพิ่ม "${p.name}" ลงตะกร้าแล้ว`);
  };

  const dealGridClass =
    activeDeals.length === 1
      ? "grid-cols-1"
      : activeDeals.length === 2
      ? "grid-cols-1 md:grid-cols-2"
      : activeDeals.length === 3
      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
      : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";

  return (
    <section className="py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div className="flex items-center gap-2.5">
            <Flame className="w-5 h-5 text-orange-400 flex-shrink-0" />
            <h2 className="text-lg sm:text-2xl font-bold text-white font-display">
              โปรโมชั่นลดราคา
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            {nearestSaleEndsAt ? (
              <>
                <span className="text-xs text-zinc-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-orange-400" />
                  เวลาโปรโมชั่นคงเหลือ
                </span>
                <div className="flex items-center gap-1 font-mono text-xs font-bold">
                  <span className="px-2 py-1 rounded bg-[#131318] border border-zinc-800 text-orange-400">
                    {hours}
                  </span>
                  <span className="text-zinc-500">:</span>
                  <span className="px-2 py-1 rounded bg-[#131318] border border-zinc-800 text-orange-400">
                    {minutes}
                  </span>
                  <span className="text-zinc-500">:</span>
                  <span className="px-2 py-1 rounded bg-[#131318] border border-zinc-800 text-orange-400">
                    {seconds}
                  </span>
                </div>
              </>
            ) : (
              <Link
                href="/products"
                className="text-xs font-semibold text-orange-400 hover:underline flex items-center gap-1"
              >
                <span>ดูสินค้าทั้งหมด</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-60 rounded-xl bg-[#131318] border border-zinc-800 animate-pulse" />
            ))}
          </div>
        ) : activeDeals.length === 1 ? (
          (() => {
            const p = activeDeals[0];
            const discountPct = p.originalPrice
              ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
              : 0;
            const itemRemaining =
              p.saleEndsAt && nowMs !== null
                ? getRemainingTimeParts(p.saleEndsAt, nowMs)
                : null;
            return (
              <div className="rounded-xl bg-[#131318] border border-zinc-800 hover:border-orange-500/50 transition-colors p-5 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <Link
                  href={`/products/${p.slug}`}
                  className="md:col-span-5 aspect-[16/10] rounded-lg bg-[#0b0b0e] p-5 flex items-center justify-center overflow-hidden"
                >
                  <img
                    src={p.images?.[0] || "/logo.png"}
                    alt={p.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/logo.png";
                    }}
                    className="max-h-full max-w-full object-contain"
                  />
                </Link>
                <div className="md:col-span-7 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="orange" className="font-mono text-xs">
                      ลด {discountPct}%
                    </Badge>
                    <span className="text-xs font-mono text-zinc-400">
                      {p.inStock ? `เหลือ ${p.stockCount} ชิ้น` : "สินค้าหมด"}
                    </span>
                    {itemRemaining && !itemRemaining.expired && (
                      <span className="inline-flex items-center gap-1 text-xs font-mono text-orange-300 bg-orange-500/10 border border-orange-500/25 px-2.5 py-0.5 rounded">
                        <Clock className="w-3.5 h-3.5" />
                        เหลือ {itemRemaining.label}
                      </span>
                    )}
                  </div>
                  <div>
                    <Link href={`/products/${p.slug}`}>
                      <h3 className="text-xl sm:text-2xl font-bold text-white hover:text-orange-400 transition-colors">
                        {p.name}
                      </h3>
                    </Link>
                    <p className="text-xs sm:text-sm text-zinc-400 mt-1 line-clamp-2">
                      {p.description}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-zinc-800">
                    <div>
                      <div className="text-2xl font-bold text-orange-400 font-mono">
                        {formatPrice(p.price)}
                      </div>
                      {p.originalPrice && (
                        <div className="text-xs text-zinc-500 line-through font-mono">
                          ราคาปกติ {formatPrice(p.originalPrice)}
                        </div>
                      )}
                    </div>
                    {isAdmin ? (
                      <Link href={`/products/${p.slug}`}>
                        <Button size="default" variant="outline">
                          ดูรายละเอียด
                        </Button>
                      </Link>
                    ) : (
                      <Button
                        size="default"
                        variant={p.inStock ? "default" : "secondary"}
                        disabled={!p.inStock}
                        onClick={() => handleAdd(p)}
                        className="gap-2"
                      >
                        <ShoppingCart className="w-4 h-4" />
                        <span>{p.inStock ? "ใส่ตะกร้าเลย" : "สินค้าหมด"}</span>
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })()
        ) : (
          <div className={`grid ${dealGridClass} gap-4`}>
            {activeDeals.map((p) => {
              const discountPct = p.originalPrice
                ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
                : 0;
              const itemRemaining =
                p.saleEndsAt && nowMs !== null
                  ? getRemainingTimeParts(p.saleEndsAt, nowMs)
                  : null;
              return (
                <div
                  key={p.id}
                  className="rounded-xl bg-[#131318] border border-zinc-800 hover:border-orange-500/50 transition-colors p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <Badge variant="orange" className="font-mono text-[11px]">
                        -{discountPct}%
                      </Badge>
                      <span className="text-[11px] font-mono text-zinc-400">
                        {p.inStock ? `เหลือ ${p.stockCount} ชิ้น` : "สินค้าหมด"}
                      </span>
                    </div>

                    {itemRemaining && !itemRemaining.expired && (
                      <div className="mb-2 inline-flex items-center gap-1 text-[11px] font-mono text-orange-300 bg-orange-500/10 border border-orange-500/25 px-2 py-0.5 rounded">
                        <Clock className="w-3 h-3" />
                        <span>เหลือ {itemRemaining.label}</span>
                      </div>
                    )}

                    <Link href={`/products/${p.slug}`} className="block">
                      <div className="aspect-[4/3] rounded-lg bg-[#0b0b0e] p-4 flex items-center justify-center mb-3">
                        <img
                          src={p.images?.[0] || "/logo.png"}
                          alt={p.name}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = "/logo.png";
                          }}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <h3 className="text-sm font-bold text-zinc-100 hover:text-orange-400 transition-colors line-clamp-1">
                        {p.name}
                      </h3>
                    </Link>
                  </div>

                  <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-base font-bold text-orange-400 font-mono">
                        {formatPrice(p.price)}
                      </div>
                      {p.originalPrice && (
                        <div className="text-[11px] text-zinc-500 line-through font-mono">
                          {formatPrice(p.originalPrice)}
                        </div>
                      )}
                    </div>
                    {isAdmin ? (
                      <Link href={`/products/${p.slug}`}>
                        <Button size="sm" variant="outline" className="text-xs px-3">
                          ดูสเปก
                        </Button>
                      </Link>
                    ) : (
                      <Button
                        size="sm"
                        variant={p.inStock ? "default" : "secondary"}
                        disabled={!p.inStock}
                        onClick={() => handleAdd(p)}
                        className="text-xs px-3"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>{p.inStock ? "ซื้อ" : "หมด"}</span>
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
