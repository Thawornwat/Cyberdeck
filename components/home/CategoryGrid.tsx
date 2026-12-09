"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export interface BrandItem {
  id?: string;
  name: string;
  slug: string;
  tagline?: string;
  badge?: string;
  icon?: string;
  color?: string;
  order?: number;
  isActive?: boolean;
}

export function CategoryGrid() {
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadBrands() {
      try {
        const res = await fetch("/api/brands", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (data.brands && data.brands.length > 0) {
            setBrands(data.brands);
          }
        }
      } catch (err) {
        console.error("Failed to load brands:", err);
      } finally {
        setLoading(false);
      }
    }
    loadBrands();
  }, []);

  if (!loading && brands.length === 0) {
    return null;
  }

  return (
    <section className="py-5 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg sm:text-xl font-bold text-white font-display">
          เลือกซื้อตามแบรนด์
        </h2>
        <Link
          href="/products"
          className="text-xs text-zinc-400 hover:text-orange-400 transition-colors font-semibold"
        >
          ดูทั้งหมด &rarr;
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-12 rounded-lg bg-[#131318] border border-zinc-800 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {brands.map((brand) => (
            <Link
              key={brand.id || brand.slug}
              href={`/products?brand=${encodeURIComponent(brand.name)}`}
              className="group px-3.5 py-3 rounded-lg bg-[#131318] border border-zinc-800 hover:border-orange-500/60 hover:bg-[#17171d] transition-colors flex items-center justify-between gap-2"
            >
              <span className="text-xs sm:text-sm font-semibold text-zinc-100 group-hover:text-orange-400 transition-colors truncate">
                {brand.name}
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-orange-400 flex-shrink-0 transition-colors" />
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
