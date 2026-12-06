"use client";

import React from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { ShoppingCart, Scale, Cpu, Monitor, Heart, Star, Clock } from "lucide-react";
import { ProductData } from "@/lib/products-data";
import { formatPrice } from "@/lib/utils";
import { getRemainingTimeParts } from "@/lib/product-helpers";
import { useCartStore } from "@/lib/cart-store";
import { useWishlistStore } from "@/lib/wishlist-store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface ProductCardProps {
  product: ProductData;
}

export function ProductCard({ product }: ProductCardProps) {
  const [mounted, setMounted] = React.useState(false);
  const [nowMs, setNowMs] = React.useState<number | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "ADMIN";
  const addItem = useCartStore((state) => state.addItem);
  const { toggleItem, isInWishlist } = useWishlistStore();
  const wishlisted = mounted && status === "authenticated" ? isInWishlist(product.id) : false;

  React.useEffect(() => {
    setMounted(true);
    if (!product.saleEndsAt) return;
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [product.saleEndsAt]);

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isAdmin) {
      toast.info("บัญชี Admin สามารถดูสินค้าได้อย่างเดียว ไม่สามารถสั่งซื้อได้");
      return;
    }

    if (status !== "authenticated") {
      toast.error("กรุณาเข้าสู่ระบบหรือสมัครสมาชิกก่อนเพิ่มสินค้าลงตะกร้า");
      router.push(`/login?callbackUrl=${encodeURIComponent(pathname || "/products")}`);
      return;
    }

    if (!product.inStock) {
      toast.error("ขออภัย สินค้านี้หมดสต็อกชั่วคราว");
      return;
    }

    const res = await addItem({
      id: `${product.id}-${product.options?.storage?.[0]?.label || "base"}`,
      productId: product.id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      originalPrice: product.originalPrice,
      image: product.images[0] || "",
      stock: product.stockCount,
      storageOption: product.options?.storage?.[0]?.label,
    });

    if (res.status === 401) {
      toast.error(res.error || "กรุณาเข้าสู่ระบบก่อนเพิ่มสินค้าลงตะกร้า");
      router.push(`/login?callbackUrl=${encodeURIComponent(pathname || "/products")}`);
      return;
    }

    if (!res.ok) {
      toast.error(res.error || "ไม่สามารถเพิ่มสินค้าลงตะกร้าได้");
      return;
    }

    toast.success(`เพิ่ม "${product.name}" ลงตะกร้าแล้ว`);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isAdmin) {
      toast.info("บัญชี Admin สามารถดูสินค้าได้อย่างเดียว ไม่สามารถสั่งซื้อได้");
      return;
    }

    if (status !== "authenticated") {
      toast.error("กรุณาเข้าสู่ระบบก่อนบันทึกรายการโปรด");
      router.push(`/login?callbackUrl=${encodeURIComponent(pathname || "/products")}`);
      return;
    }
    toggleItem({
      id: product.id,
      slug: product.slug,
      name: product.name,
      brand: product.brand,
      price: product.price,
      originalPrice: product.originalPrice,
      image: product.images[0] || "",
    });
    toast.success(
      wishlisted ? "นำออกจากรายการโปรดแล้ว" : `บันทึก "${product.name}" ในรายการโปรดแล้ว`
    );
  };

  const saleRemaining =
    product.originalPrice && product.saleEndsAt && nowMs !== null
      ? getRemainingTimeParts(product.saleEndsAt, nowMs)
      : null;

  const isSaleExpired = Boolean(saleRemaining?.expired);
  const displayPrice = isSaleExpired && product.originalPrice ? product.originalPrice : product.price;
  const displayOriginalPrice = isSaleExpired ? undefined : product.originalPrice;

  const discountPercent = displayOriginalPrice
    ? Math.round(((displayOriginalPrice - displayPrice) / displayOriginalPrice) * 100)
    : 0;

  return (
    <div className="group relative rounded-xl bg-[#131318] border border-zinc-800 hover:border-orange-500/50 transition-all duration-200 flex flex-col overflow-hidden">
      {/* Top badges */}
      <div className="absolute top-3 left-3 z-10 flex flex-col gap-1 items-start">
        {!product.inStock && (
          <Badge variant="destructive" className="text-[11px] font-bold">
            สินค้าหมด
          </Badge>
        )}
        {discountPercent > 0 && (
          <Badge variant="orange" className="text-[11px] font-bold font-mono">
            -{discountPercent}%
          </Badge>
        )}
        {product.inStock && product.stockCount > 0 && product.stockCount <= 3 && (
          <Badge variant="outline" className="text-[10px] bg-[#0b0b0e]/90 border-amber-500/40 text-amber-400">
            เหลือ {product.stockCount} ชิ้น
          </Badge>
        )}
        {saleRemaining && !saleRemaining.expired && (
          <Badge variant="outline" className="text-[10px] bg-[#0b0b0e]/90 border-orange-500/40 text-orange-300 font-mono">
            <Clock className="w-2.5 h-2.5 mr-1" />
            {saleRemaining.label}
          </Badge>
        )}
      </div>

      {/* Quick Actions */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
        {!isAdmin && (
          <button
            type="button"
            onClick={handleWishlist}
            className={`p-2 rounded-lg border backdrop-blur-sm transition-colors cursor-pointer ${
              wishlisted
                ? "bg-orange-500/15 border-orange-500/50 text-orange-400"
                : "bg-[#0b0b0e]/85 border-zinc-800 text-zinc-400 hover:text-orange-400"
            }`}
            title="บันทึกรายการโปรด"
          >
            <Heart className={`w-3.5 h-3.5 ${wishlisted ? "fill-orange-400" : ""}`} />
          </button>
        )}
        <Link
          href={`/compare?p1=${product.id}`}
          className="p-2 rounded-lg bg-[#0b0b0e]/85 border border-zinc-800 text-zinc-400 hover:text-orange-400 hover:border-orange-500/50 transition-colors"
          title="เปรียบเทียบรุ่นนี้"
        >
          <Scale className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Image Container */}
      <Link
        href={`/products/${product.slug}`}
        className="relative aspect-[4/3] w-full bg-[#0e0e12] p-6 flex items-center justify-center overflow-hidden border-b border-zinc-800/60"
      >
        <img
          src={product.images?.[0] || "/logo.png"}
          alt={product.name}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = "/logo.png";
          }}
          className={`max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105 ${
            !product.inStock ? "opacity-50 grayscale" : ""
          }`}
          loading="lazy"
        />
      </Link>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-mono text-orange-400 font-semibold uppercase tracking-wider text-[11px]">
              {product.brand}
            </span>
            {product.reviewsCount > 0 && (
              <span className="flex items-center gap-1 text-[11px] font-mono text-zinc-300">
                <Star className="w-3 h-3 fill-orange-400 text-orange-400" />
                {product.rating} ({product.reviewsCount})
              </span>
            )}
          </div>

          <Link href={`/products/${product.slug}`}>
            <h3 className="font-bold text-sm sm:text-base text-zinc-100 group-hover:text-orange-400 transition-colors line-clamp-1">
              {product.name}
            </h3>
          </Link>

          <div className="grid grid-cols-2 gap-1.5 mt-3 text-[11px] text-zinc-300">
            <div className="flex items-center gap-1.5 bg-[#0b0b0e] px-2 py-1 rounded-md border border-zinc-800 truncate">
              <Cpu className="w-3 h-3 text-orange-400 flex-shrink-0" />
              <span className="truncate font-mono">{product.specs.processor.split("(")[0]}</span>
            </div>
            <div className="flex items-center gap-1.5 bg-[#0b0b0e] px-2 py-1 rounded-md border border-zinc-800 truncate">
              <Monitor className="w-3 h-3 text-zinc-400 flex-shrink-0" />
              <span className="truncate font-mono">{product.specs.display.split(",")[0]}</span>
            </div>
          </div>
        </div>

        {/* Pricing & CTA */}
        <div className="pt-3 border-t border-zinc-800 flex items-center justify-between gap-2">
          <div>
            <div className="text-base sm:text-lg font-bold text-orange-400 font-mono tracking-tight">
              {formatPrice(displayPrice)}
            </div>
            {displayOriginalPrice && (
              <div className="text-[11px] text-zinc-500 line-through font-mono -mt-0.5">
                {formatPrice(displayOriginalPrice)}
              </div>
            )}
          </div>

          {isAdmin ? (
            <Link href={`/products/${product.slug}`}>
              <Button size="sm" variant="outline" className="px-3 text-xs font-bold">
                ดูสเปก
              </Button>
            </Link>
          ) : (
            <Button
              size="sm"
              variant={product.inStock ? "default" : "secondary"}
              disabled={!product.inStock}
              onClick={handleAddToCart}
              className="px-3 text-xs font-bold"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>{product.inStock ? "ใส่ตะกร้า" : "หมดสต็อก"}</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
