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

  return (
    <section className="py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="rounded-xl bg-[#131318] border border-orange-500/30 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white font-display">
                ดีลลดราคาประจำวัน (Daily Deals)
              </h2>
              <p className="text-xs text-zinc-400">
                สินค้าที่กำลังจัดโปรโมชั่นราคาพิเศษในระบบ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {nearestSaleEndsAt ? (
              <>
                <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                  <Clock className="w-4 h-4 text-orange-400" />
                  <span>เวลาโปรโมชั่นคงเหลือ</span>
                </div>
                <div className="flex items-center gap-1 font-mono text-xs font-bold">
                  <span className="px-2 py-1 rounded bg-[#0b0b0e] border border-zinc-800 text-orange-400">
                    {hours}
                  </span>
                  <span className="text-zinc-500">:</span>
                  <span className="px-2 py-1 rounded bg-[#0b0b0e] border border-zinc-800 text-orange-400">
                    {minutes}
                  </span>
                  <span className="text-zinc-500">:</span>
                  <span className="px-2 py-1 rounded bg-[#0b0b0e] border border-zinc-800 text-orange-400">
                    {seconds}
                  </span>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-1.5 text-xs text-orange-300 bg-orange-500/10 border border-orange-500/30 px-3 py-1.5 rounded-lg">
                <Clock className="w-3.5 h-3.5" />
                <span>โปรโมชั่นราคาพิเศษต่อเนื่อง</span>
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-60 rounded-xl bg-[#0b0b0e] border border-zinc-800 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                  className="rounded-xl bg-[#0b0b0e] border border-zinc-800 hover:border-orange-500/50 transition-colors p-4 flex flex-col justify-between gap-3"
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
                      <div className="aspect-[4/3] rounded-lg bg-[#131318] p-4 flex items-center justify-center mb-3">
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

        <div className="flex justify-end">
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-400 hover:underline"
          >
            <span>ดูโปรโมชั่นทั้งหมดในแค็ตตาล็อก</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
