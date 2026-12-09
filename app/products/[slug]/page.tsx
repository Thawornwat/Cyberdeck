"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  ShoppingCart,
  Scale,
  CheckCircle2,
  Cpu,
  Battery,
  Monitor,
  HardDrive,
  Heart,
  Loader2,
  Star,
  AlertCircle,
  Clock,
} from "lucide-react";
import { ProductData } from "@/lib/products-data";
import { formatPrice } from "@/lib/utils";
import { getRemainingTimeParts } from "@/lib/product-helpers";
import { useCartStore } from "@/lib/cart-store";
import { useWishlistStore } from "@/lib/wishlist-store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ProductReviews } from "@/components/products/ProductReviews";
import { toast } from "sonner";

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { data: session, status } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "ADMIN";
  const [product, setProduct] = useState<ProductData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);

  const [selectedStorageIndex, setSelectedStorageIndex] = useState(0);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<"specs" | "performance" | "reviews">("specs");
  const [nowMs, setNowMs] = useState<number | null>(null);

  const addItem = useCartStore((state) => state.addItem);
  const { toggleItem, isInWishlist } = useWishlistStore();

  useEffect(() => {
    let isMounted = true;
    async function load() {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/products/${resolvedParams.slug}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const json = await res.json();
          if (isMounted && json.data) {
            setProduct(json.data);
            return;
          }
        }
        if (isMounted) setIsError(true);
      } catch (err) {
        console.error("Failed to load product detail:", err);
        if (isMounted) setIsError(true);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    load();
    return () => {
      isMounted = false;
    };
  }, [resolvedParams.slug]);

  useEffect(() => {
    if (!product?.saleEndsAt) return;
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [product?.saleEndsAt]);

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
        <p className="text-xs text-zinc-400 font-mono">กำลังโหลดข้อมูลสินค้า...</p>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="max-w-md mx-auto py-24 text-center space-y-4 px-4">
        <h2 className="text-2xl font-bold text-white">ไม่พบสินค้านี้ในระบบ</h2>
        <p className="text-xs text-zinc-400">
          สินค้าที่คุณค้นหาอาจถูกลบหรือเปลี่ยนชื่อรุ่นแล้ว
        </p>
        <Link href="/products">
          <Button variant="default" size="sm">
            กลับไปดูสินค้าทั้งหมด
          </Button>
        </Link>
      </div>
    );
  }

  const isWishlisted = status === "authenticated" ? isInWishlist(product.id) : false;
  const currentStorage = product.options?.storage?.[selectedStorageIndex];
  const saleRemaining =
    product.originalPrice && product.saleEndsAt && nowMs !== null
      ? getRemainingTimeParts(product.saleEndsAt, nowMs)
      : null;
  const isSaleExpired = Boolean(saleRemaining?.expired);
  const activeBasePrice = isSaleExpired && product.originalPrice ? product.originalPrice : product.price;
  const activeOriginalPrice = isSaleExpired ? undefined : product.originalPrice;
  const finalPrice = activeBasePrice + (currentStorage?.priceOffset || 0);

  const handleAddToCart = async () => {
    if (isAdmin) {
      toast.info("บัญชี Admin สามารถดูสินค้าได้อย่างเดียว ไม่สามารถสั่งซื้อได้");
      return;
    }
    if (status !== "authenticated") {
      toast.error("กรุณาเข้าสู่ระบบหรือสมัครสมาชิกก่อนเพิ่มสินค้าลงตะกร้า");
      router.push(`/login?callbackUrl=${encodeURIComponent(`/products/${product.slug}`)}`);
      return;
    }
    if (!product.inStock) {
      toast.error("ขออภัย สินค้านี้หมดสต็อกชั่วคราว");
      return;
    }

    const res = await addItem({
      id: `${product.id}-${currentStorage?.label || "base"}`,
      productId: product.id,
      name: product.name,
      slug: product.slug,
      price: finalPrice,
      originalPrice: product.originalPrice,
      image: product.images[selectedImageIndex] || product.images[0],
      storageOption: currentStorage?.label,
      stock: product.stockCount,
    });

    if (res.status === 401) {
      toast.error(res.error || "กรุณาเข้าสู่ระบบก่อนเพิ่มสินค้าลงตะกร้า");
      router.push(`/login?callbackUrl=${encodeURIComponent(`/products/${product.slug}`)}`);
      return;
    }
    if (!res.ok) {
      toast.error(res.error || "ไม่สามารถเพิ่มสินค้าลงตะกร้าได้");
      return;
    }

    toast.success(`เพิ่ม "${product.name}" ลงตะกร้าแล้ว`);
  };

  const perfMetrics = [
    { label: "ประสิทธิภาพการเล่นเกม (Gaming)", value: product.perfGaming },
    { label: "ความอึดแบตเตอรี่ (Battery)", value: product.perfBattery },
    { label: "ความคล่องตัวพกพา (Portability)", value: product.perfPortable },
    { label: "ระบบระบายความร้อน (Cooling)", value: product.perfCooling },
    { label: "ความคุ้มค่าต่อราคา (Value)", value: product.perfValue },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-zinc-400">
        <Link href="/" className="hover:text-orange-400">
          หน้าแรก
        </Link>
        <span>/</span>
        <Link href="/products" className="hover:text-orange-400">
          สินค้าทั้งหมด
        </Link>
        <span>/</span>
        <span className="text-zinc-200 truncate">{product.name}</span>
      </div>

      {/* Main Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="aspect-[4/3] rounded-xl bg-[#131318] border border-zinc-800 p-6 flex items-center justify-center overflow-hidden">
            <img
              src={product.images[selectedImageIndex] || product.images[0]}
              alt={product.name}
              className="max-h-full max-w-full object-contain"
            />
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedImageIndex(i)}
                  className={`aspect-square rounded-lg bg-[#131318] border p-1.5 overflow-hidden cursor-pointer transition-colors ${
                    selectedImageIndex === i
                      ? "border-orange-500"
                      : "border-zinc-800 hover:border-zinc-700"
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.name} ${i + 1}`}
                    className="w-full h-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Info & Actions */}
        <div className="lg:col-span-6 space-y-6 bg-[#131318] border border-zinc-800 rounded-xl p-6 sm:p-8">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant="orange" className="font-mono uppercase text-[11px]">
                  {product.brand}
                </Badge>
                {product.inStock ? (
                  <Badge variant="success" className="text-[11px]">
                    พร้อมส่ง ({product.stockCount} ชิ้น)
                  </Badge>
                ) : (
                  <Badge variant="destructive" className="text-[11px]">
                    สินค้าหมดชั่วคราว
                  </Badge>
                )}
              </div>

              {product.reviewsCount > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab("reviews")}
                  className="flex items-center gap-1 text-xs font-mono text-zinc-300 hover:text-orange-400 cursor-pointer"
                >
                  <Star className="w-3.5 h-3.5 fill-orange-400 text-orange-400" />
                  <span>{product.rating.toFixed(1)}</span>
                  <span className="text-zinc-500">({product.reviewsCount} รีวิว)</span>
                </button>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-white font-display">
              {product.name}
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed">{product.description}</p>
          </div>

          {/* Price */}
          <div className="p-4 rounded-lg bg-[#0b0b0e] border border-zinc-800 flex items-baseline justify-between flex-wrap gap-3">
            <div>
              <div className="text-3xl font-bold text-orange-400 font-mono">
                {formatPrice(finalPrice)}
              </div>
              {activeOriginalPrice && (
                <div className="text-xs text-zinc-500 line-through font-mono">
                  ราคาปกติ {formatPrice(activeOriginalPrice)}
                </div>
              )}
            </div>
            <div className="flex flex-col items-end gap-1">
              <div className="text-xs text-zinc-400 font-mono">
                ยอดขายแล้ว {product.sold || 0} เครื่อง
              </div>
              {saleRemaining && !saleRemaining.expired && (
                <div className="inline-flex items-center gap-1.5 text-xs font-mono text-orange-300 bg-orange-500/10 border border-orange-500/30 px-2.5 py-1 rounded-md">
                  <Clock className="w-3.5 h-3.5" />
                  <span>ลดราคาเหลือ {saleRemaining.label}</span>
                </div>
              )}
            </div>
          </div>

          {/* Storage Option */}
          {product.options?.storage && product.options.storage.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-semibold text-zinc-400">ความจุเครื่อง</span>
              <div className="flex flex-wrap gap-2">
                {product.options.storage.map((opt, idx) => (
                  <button
                    key={opt.label}
                    onClick={() => setSelectedStorageIndex(idx)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-mono font-semibold border cursor-pointer transition-colors ${
                      selectedStorageIndex === idx
                        ? "bg-orange-500/15 border-orange-500 text-orange-300"
                        : "bg-[#0b0b0e] border-zinc-800 text-zinc-300 hover:border-zinc-700"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quick Spec Pills */}
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 rounded-lg bg-[#0b0b0e] border border-zinc-800 flex items-center gap-2.5">
              <Cpu className="w-4 h-4 text-orange-400 flex-shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] text-zinc-500">Processor</div>
                <div className="font-mono text-zinc-200 truncate">{product.specs.processor}</div>
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#0b0b0e] border border-zinc-800 flex items-center gap-2.5">
              <Monitor className="w-4 h-4 text-orange-400 flex-shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] text-zinc-500">Display</div>
                <div className="font-mono text-zinc-200 truncate">{product.specs.display}</div>
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#0b0b0e] border border-zinc-800 flex items-center gap-2.5">
              <HardDrive className="w-4 h-4 text-orange-400 flex-shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] text-zinc-500">Memory</div>
                <div className="font-mono text-zinc-200 truncate">{product.specs.ram}</div>
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#0b0b0e] border border-zinc-800 flex items-center gap-2.5">
              <Battery className="w-4 h-4 text-orange-400 flex-shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] text-zinc-500">Battery</div>
                <div className="font-mono text-zinc-200 truncate">{product.specs.battery}</div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2.5 pt-2">
            {isAdmin ? (
              <div className="flex-1 px-4 py-2.5 rounded-lg bg-[#0b0b0e] border border-orange-500/30 text-xs text-orange-300 flex items-center justify-center font-medium">
                โหมด Admin: ดูรายละเอียดสินค้าอย่างเดียว (ไม่สามารถสั่งซื้อได้)
              </div>
            ) : (
              <>
                <Button
                  variant={product.inStock ? "default" : "secondary"}
                  size="lg"
                  disabled={!product.inStock}
                  onClick={handleAddToCart}
                  className="flex-1 gap-2"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>{product.inStock ? "เพิ่มลงตะกร้า" : "สินค้าหมดสต็อก"}</span>
                </Button>

                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => {
                    if (status !== "authenticated") {
                      toast.error("กรุณาเข้าสู่ระบบก่อนบันทึกรายการโปรด");
                      router.push(`/login?callbackUrl=${encodeURIComponent(`/products/${product.slug}`)}`);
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
                      isWishlisted ? "นำออกจากรายการโปรดแล้ว" : "บันทึกในรายการโปรดแล้ว"
                    );
                  }}
                  className={isWishlisted ? "border-orange-500 text-orange-400" : ""}
                  title="บันทึกรายการโปรด"
                >
                  <Heart className={`w-4 h-4 ${isWishlisted ? "fill-orange-400" : ""}`} />
                </Button>
              </>
            )}

            <Link href={`/compare?p1=${product.id}`} className="w-full sm:w-auto">
              <Button variant="outline" size="lg" className="gap-2 w-full sm:w-auto">
                <Scale className="w-4 h-4 text-orange-400" />
                <span>เทียบสเปก</span>
              </Button>
            </Link>
          </div>

          {!product.inStock && (
            <div className="flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/25 rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>ขณะนี้สินค้าหมดสต็อก คุณสามารถกดบันทึกรายการโปรดไว้ก่อนได้</span>
            </div>
          )}
        </div>
      </div>

      {/* Tabs: Specs / Performance / Reviews */}
      <div className="space-y-6">
        <div className="flex items-center gap-2 border-b border-zinc-800 pb-3 overflow-x-auto">
          {[
            { id: "specs", label: "ตารางสเปกฮาร์ดแวร์" },
            { id: "performance", label: "คะแนนประสิทธิภาพ (0-100)" },
            { id: "reviews", label: `รีวิวจากผู้ใช้งาน (${product.reviewsCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as "specs" | "performance" | "reviews")}
              className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                activeTab === tab.id
                  ? "bg-orange-500 text-zinc-950"
                  : "bg-[#131318] text-zinc-400 border border-zinc-800 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "specs" && (
          <div className="space-y-6">
            <div className="rounded-xl bg-[#131318] border border-zinc-800 overflow-hidden divide-y divide-zinc-800 text-xs sm:text-sm">
              {[
                ["หน่วยประมวลผล (CPU)", product.specs.processor],
                ["กราฟิก (GPU)", product.specs.gpu],
                ["หน่วยความจำ (RAM)", product.specs.ram],
                ["ความจุ (Storage)", product.specs.storage],
                ["หน้าจอ (Display)", product.specs.display],
                ["แบตเตอรี่ (Battery)", product.specs.battery],
                ["น้ำหนักตัวเครื่อง", product.specs.weight],
                ["ระบบปฏิบัติการ (OS)", product.specs.os],
                ["การเชื่อมต่อ & พอร์ต", product.specs.ports],
              ].map(([label, val], idx) => (
                <div
                  key={label}
                  className={`flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 py-3.5 px-4 sm:px-5 ${
                    idx % 2 === 0 ? "bg-[#0e0e12]" : ""
                  }`}
                >
                  <div className="font-semibold text-zinc-400 sm:w-1/3 flex-shrink-0">
                    {label}
                  </div>
                  <div className="text-zinc-100 font-mono break-words">{val}</div>
                </div>
              ))}
            </div>

            {product.highlights.length > 0 && (
              <div className="p-6 rounded-xl bg-[#131318] border border-zinc-800 space-y-3">
                <h3 className="text-sm font-bold text-white">สเปกเด่นของรุ่นนี้</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-zinc-300">
                  {product.highlights.map((h, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-orange-400 flex-shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "performance" && (
          <div className="p-6 rounded-xl bg-[#131318] border border-zinc-800 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-white">
                ดัชนีคะแนนประสิทธิภาพฮาร์ดแวร์ (0–100)
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                อ้างอิงจากคะแนนประเมินสเปกของร้าน เพื่อช่วยเปรียบเทียบความเหมาะสมกับการใช้งาน
              </p>
            </div>
            <div className="space-y-4 pt-2">
              {perfMetrics.map((m) => (
                <div key={m.label} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-300 font-medium">{m.label}</span>
                    <span className="font-mono font-bold text-orange-400">{m.value} / 100</span>
                  </div>
                  <div className="w-full h-2.5 bg-[#0b0b0e] border border-zinc-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-orange-500 rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, Math.max(0, m.value))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "reviews" && (
          <ProductReviews productId={product.id} productName={product.name} />
        )}
      </div>
    </div>
  );
}
