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
    <section className="py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex items-end justify-between mb-5">
        <div>
          <span className="text-[11px] font-mono text-orange-400 uppercase tracking-wider font-semibold">
            Brands & Lineup
          </span>
          <h2 className="text-xl sm:text-2xl font-bold text-white font-display mt-0.5">
            เลือกช้อปตามแบรนด์
          </h2>
        </div>
        <Link
          href="/products"
          className="text-xs text-zinc-400 hover:text-orange-400 transition-colors font-semibold"
        >
          ดูทั้งหมด &rarr;
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-[#131318] border border-zinc-800 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {brands.map((brand) => (
            <Link
              key={brand.id || brand.slug}
              href={`/products?brand=${encodeURIComponent(brand.name)}`}
              className="group px-4 py-3.5 rounded-xl bg-[#131318] border border-zinc-800 hover:border-orange-500/60 hover:bg-[#17171d] transition-all flex items-center justify-between gap-3"
            >
              <h3 className="text-sm font-bold text-zinc-100 group-hover:text-orange-400 transition-colors truncate">
                {brand.name}
              </h3>
              <ArrowUpRight className="w-4 h-4 text-zinc-600 group-hover:text-orange-400 flex-shrink-0 transition-colors" />
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
