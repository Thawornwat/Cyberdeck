"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Scale,
  Cpu,
  Monitor,
  Battery,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/utils";
import { ProductData } from "@/lib/products-data";

export function HeroCarousel() {
  const [products, setProducts] = useState<ProductData[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/products", { cache: "no-store" });
        const data = await res.json();
        if (data.success && Array.isArray(data.data)) {
          const featured = data.data.filter((p: ProductData) => p.featured);
          setProducts(featured.length > 0 ? featured : data.data.slice(0, 5));
        }
      } catch (err) {
        console.error("Failed to load hero products:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  useEffect(() => {
    if (products.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % products.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [products.length]);

  if (!loading && products.length === 0) {
    return (
      <section className="bg-gradient-to-b from-[#131318] to-[#0b0b0e] border-b border-zinc-800/80 py-10 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-5">
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white font-display leading-tight">
              เครื่องเล่นเกม <span className="text-orange-500">PC Handheld</span>
              <br />
              สำหรับเกมเมอร์พกพาตัวจริง
            </h1>

            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-xl">
              รวมเครื่องเล่นเกมพกพาสเปกพีซีแท้ Steam Deck OLED, ROG Ally X, Legion Go
              พร้อมเทียบสเปกชัดเจนและชำระเงินผ่าน PromptPay QR
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link href="/products">
                <Button variant="default" size="lg" className="gap-2">
                  <span>ดูสินค้าทั้งหมด</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link href="/compare">
                <Button variant="outline" size="lg" className="gap-2">
                  <Scale className="w-4 h-4 text-orange-400" />
                  <span>เปรียบเทียบสเปก</span>
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const activeProduct = products[currentSlide];

  return (
    <section className="bg-gradient-to-b from-[#131318] to-[#0b0b0e] border-b border-zinc-800/80 py-6 sm:py-10 lg:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {loading || !activeProduct ? (
          <div className="h-[380px] rounded-xl bg-[#131318] animate-pulse" />
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
              {/* Product Image: Shown first on mobile so product stands out immediately */}
              <div className="lg:col-span-6 order-first lg:order-last">
                <Link
                  href={`/products/${activeProduct.slug}`}
                  className="block w-full aspect-[16/10] sm:aspect-[4/3] rounded-2xl bg-[#0b0b0e] border border-zinc-800/80 p-5 sm:p-8 flex items-center justify-center overflow-hidden group"
                >
                  <img
                    src={activeProduct.images?.[0] || "/logo.png"}
                    alt={activeProduct.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/logo.png";
                    }}
                    className="max-h-full max-w-full object-contain transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </Link>
              </div>

              {/* Product Details */}
              <div className="lg:col-span-6 space-y-4 sm:space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="orange" className="font-mono text-[11px] uppercase">
                    {activeProduct.brand}
                  </Badge>
                  {activeProduct.originalPrice && (
                    <Badge variant="success" className="text-[11px]">
                      โปรโมชั่นลดราคา
                    </Badge>
                  )}
                  {!activeProduct.inStock && (
                    <Badge variant="destructive" className="text-[11px]">
                      สินค้าหมดชั่วคราว
                    </Badge>
                  )}
                </div>

                <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold text-white font-display tracking-tight leading-tight">
                  {activeProduct.name}
                </h1>

                <p className="text-sm text-zinc-400 leading-relaxed max-w-xl line-clamp-2">
                  {activeProduct.description}
                </p>

                {/* Spec Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 max-w-xl">
                  <div className="px-3 py-2 rounded-lg bg-[#0b0b0e] border border-zinc-800/90 flex items-center gap-2 text-xs">
                    <Cpu className="w-4 h-4 text-orange-400 flex-shrink-0" />
                    <span className="truncate text-zinc-200 font-mono">
                      {activeProduct.specs.processor.split("(")[0]}
                    </span>
                  </div>
                  <div className="px-3 py-2 rounded-lg bg-[#0b0b0e] border border-zinc-800/90 flex items-center gap-2 text-xs">
                    <Monitor className="w-4 h-4 text-orange-400 flex-shrink-0" />
                    <span className="truncate text-zinc-200 font-mono">
                      {activeProduct.specs.display}
                    </span>
                  </div>
                  <div className="px-3 py-2 rounded-lg bg-[#0b0b0e] border border-zinc-800/90 flex items-center gap-2 text-xs">
                    <Battery className="w-4 h-4 text-orange-400 flex-shrink-0" />
                    <span className="truncate text-zinc-200 font-mono">
                      {activeProduct.specs.battery}
                    </span>
                  </div>
                </div>

                {/* Price & CTA */}
                <div className="pt-2 flex flex-wrap items-center justify-between sm:justify-start gap-4 sm:gap-6">
                  <div>
                    <div className="text-2xl sm:text-3xl font-bold text-orange-400 font-mono">
                      {formatPrice(activeProduct.price)}
                    </div>
                    {activeProduct.originalPrice && (
                      <div className="text-xs text-zinc-500 line-through font-mono">
                        ปกติ {formatPrice(activeProduct.originalPrice)}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <Link href={`/products/${activeProduct.slug}`}>
                      <Button variant="default" size="lg" className="gap-2">
                        <span>ดูรายละเอียด</span>
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    </Link>
                    <Link href={`/compare?p1=${activeProduct.id}`}>
                      <Button variant="outline" size="lg" className="gap-2">
                        <Scale className="w-4 h-4 text-orange-400" />
                        <span className="hidden sm:inline">เปรียบเทียบ</span>
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Slide Controls */}
            {products.length > 1 && (
              <div className="flex items-center justify-between border-t border-zinc-800/60 pt-4">
                <div className="flex items-center gap-2">
                  {products.map((p, idx) => (
                    <button
                      key={p.id}
                      onClick={() => setCurrentSlide(idx)}
                      aria-label={`สไลด์ที่ ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === currentSlide
                          ? "w-8 bg-orange-500"
                          : "w-2 bg-zinc-700 hover:bg-zinc-500"
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      setCurrentSlide((prev) => (prev - 1 + products.length) % products.length)
                    }
                    aria-label="ก่อนหน้า"
                    className="p-2 rounded-lg bg-[#0b0b0e] border border-zinc-800 text-zinc-400 hover:text-white hover:border-orange-500/50 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setCurrentSlide((prev) => (prev + 1) % products.length)}
                    aria-label="ถัดไป"
                    className="p-2 rounded-lg bg-[#0b0b0e] border border-zinc-800 text-zinc-400 hover:text-white hover:border-orange-500/50 transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
