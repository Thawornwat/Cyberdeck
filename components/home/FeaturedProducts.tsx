"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, PackagePlus } from "lucide-react";
import { ProductData } from "@/lib/products-data";
import { ProductCard } from "@/components/products/ProductCard";
import { Button } from "@/components/ui/button";

export function FeaturedProducts() {
  const [products, setProducts] = useState<ProductData[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>("all");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/products", { cache: "no-store" });
        const data = await res.json();
        if (data.success) {
          setProducts(data.data || []);
        }
      } catch (err) {
        console.error("Failed to load featured products:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const tabs = [
    { id: "all", label: "ทั้งหมด" },
    { id: "featured", label: "รุ่นแนะนำ" },
    { id: "oled", label: "จอ OLED / 120Hz+" },
    { id: "deals", label: "ลดราคา" },
  ];

  const filteredProducts = products.filter((p) => {
    if (activeTab === "featured") return p.featured || (p.sold || 0) > 0;
    if (activeTab === "oled")
      return (
        p.specs?.display?.toUpperCase().includes("OLED") ||
        p.specs?.display?.includes("120Hz") ||
        p.specs?.display?.includes("144Hz")
      );
    if (activeTab === "deals")
      return Boolean(p.originalPrice && p.originalPrice > p.price);
    return true;
  });

  return (
    <section className="py-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <span className="text-[11px] font-mono text-orange-400 uppercase tracking-wider font-semibold">
            Catalog Highlights
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-white font-display mt-0.5">
            สินค้า PC Handheld & อุปกรณ์เสริม
          </h2>
        </div>

        {products.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-orange-500 text-zinc-950"
                    : "bg-[#131318] text-zinc-400 border border-zinc-800 hover:text-white hover:border-zinc-700"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-80 rounded-xl bg-[#131318] border border-zinc-800 animate-pulse"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="p-12 rounded-xl bg-[#131318] border border-dashed border-zinc-800 text-center space-y-4">
          <div className="w-12 h-12 rounded-lg bg-orange-500/10 border border-orange-500/30 flex items-center justify-center text-orange-400 mx-auto">
            <PackagePlus className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-white">ยังไม่มีสินค้าในระบบ</h3>
          <p className="text-xs text-zinc-400 max-w-md mx-auto">
            สามารถเพิ่มรายการสินค้าได้ทันทีจากหน้าจัดการระบบแอดมิน
          </p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="p-10 rounded-xl bg-[#131318] border border-zinc-800 text-center text-sm text-zinc-400">
          ไม่พบสินค้าในหมวดนี้
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredProducts.slice(0, 8).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {products.length > 0 && (
        <div className="mt-8 text-center">
          <Link href="/products">
            <Button variant="outline" size="default" className="gap-2">
              <span>ดูสินค้าทั้งหมด ({products.length} รุ่น)</span>
              <ArrowRight className="w-4 h-4 text-orange-400" />
            </Button>
          </Link>
        </div>
      )}
    </section>
  );
}
