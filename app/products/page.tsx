"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Search, X, RotateCcw, Loader2, SlidersHorizontal } from "lucide-react";
import { ProductData } from "@/lib/products-data";
import { ProductCard } from "@/components/products/ProductCard";
import { Button } from "@/components/ui/button";

interface BrandOption {
  id?: string;
  name: string;
  slug?: string;
}

function matchProductBrand(product: ProductData, brandTarget: string): boolean {
  if (!brandTarget || brandTarget === "all") return true;
  const target = brandTarget.trim().toLowerCase();
  const pBrand = (product.brand || "").trim().toLowerCase();
  const pName = (product.name || "").trim().toLowerCase();
  const cleanTarget = target.replace(/[^a-z0-9ก-๙]/g, "");
  const cleanPBrand = pBrand.replace(/[^a-z0-9ก-๙]/g, "");
  const cleanPName = pName.replace(/[^a-z0-9ก-๙]/g, "");

  return (
    pBrand === target ||
    cleanPBrand.includes(cleanTarget) ||
    cleanTarget.includes(cleanPBrand) ||
    cleanPName.includes(cleanTarget)
  );
}

function ProductCatalogContent() {
  const searchParams = useSearchParams();
  const initialBrand = searchParams.get("brand") || "all";

  const [products, setProducts] = useState<ProductData[]>([]);
  const [dbBrands, setDbBrands] = useState<BrandOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBrand, setSelectedBrand] = useState<string>(initialBrand);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [displayFilter, setDisplayFilter] = useState<string>("all");
  const [priceRange, setPriceRange] = useState<string>("all");
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<string>("newest");

  useEffect(() => {
    const br = searchParams.get("brand");
    if (br) setSelectedBrand(br);
  }, [searchParams]);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      setIsLoading(true);
      try {
        const [prodRes, brandsRes] = await Promise.allSettled([
          fetch("/api/products", { cache: "no-store" }),
          fetch("/api/brands", { cache: "no-store" }),
        ]);

        if (!isMounted) return;

        if (prodRes.status === "fulfilled" && prodRes.value.ok) {
          const json = await prodRes.value.json();
          if (json.success) setProducts(json.data || []);
        }

        if (brandsRes.status === "fulfilled" && brandsRes.value.ok) {
          const json = await brandsRes.value.json();
          if (json.success && Array.isArray(json.brands)) {
            setDbBrands(
              json.brands.map((b: any) => ({ id: b.id, name: b.name, slug: b.slug }))
            );
          }
        }
      } catch (err) {
        console.error("Failed to load catalog data:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  const availableBrands = useMemo(() => {
    const map = new Map<string, BrandOption>();
    dbBrands.forEach((b) => map.set(b.name.toLowerCase(), b));
    products.forEach((p) => {
      const bName = (p.brand || "").trim();
      if (bName && !map.has(bName.toLowerCase())) {
        map.set(bName.toLowerCase(), { name: bName });
      }
    });
    return Array.from(map.values());
  }, [dbBrands, products]);

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (!matchProductBrand(p, selectedBrand)) return false;

        if (selectedCategory !== "all" && p.category !== selectedCategory) return false;

        if (inStockOnly && !p.inStock) return false;

        if (displayFilter === "oled" && !p.specs.display.toUpperCase().includes("OLED"))
          return false;
        if (
          displayFilter === "high_hz" &&
          !p.specs.display.includes("120Hz") &&
          !p.specs.display.includes("144Hz")
        )
          return false;

        if (priceRange === "under20k" && p.price >= 20000) return false;
        if (priceRange === "20k-30k" && (p.price < 20000 || p.price > 30000)) return false;
        if (priceRange === "over30k" && p.price <= 30000) return false;

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const match =
            p.name.toLowerCase().includes(q) ||
            p.brand.toLowerCase().includes(q) ||
            p.specs.processor.toLowerCase().includes(q) ||
            p.specs.display.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q);
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "price-asc") return a.price - b.price;
        if (sortBy === "price-desc") return b.price - a.price;
        if (sortBy === "popular") return (b.sold || 0) - (a.sold || 0);
        if (sortBy === "rating") return (b.rating || 0) - (a.rating || 0);
        return (
          new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        );
      });
  }, [
    products,
    selectedBrand,
    selectedCategory,
    displayFilter,
    priceRange,
    inStockOnly,
    searchQuery,
    sortBy,
  ]);

  const clearFilters = () => {
    setSelectedBrand("all");
    setSelectedCategory("all");
    setDisplayFilter("all");
    setPriceRange("all");
    setInStockOnly(false);
    setSearchQuery("");
    setSortBy("newest");
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
        <p className="text-xs text-zinc-400 font-mono">กำลังโหลดรายการสินค้า...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white font-display">
            สินค้าทั้งหมด
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            พบสินค้าที่ตรงเงื่อนไข{" "}
            <strong className="text-orange-400 font-mono">{filteredProducts.length}</strong>{" "}
            รายการ
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="ค้นหารุ่น, ชิปเซ็ต..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#131318] border border-zinc-800 rounded-lg pl-9 pr-8 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-orange-500"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="w-full sm:w-auto bg-[#131318] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-orange-500 cursor-pointer"
          >
            <option value="newest">มาใหม่ล่าสุด</option>
            <option value="popular">ยอดขายสูงสุด</option>
            <option value="rating">คะแนนรีวิวสูงสุด</option>
            <option value="price-asc">ราคา: ต่ำ → สูง</option>
            <option value="price-desc">ราคา: สูง → ต่ำ</option>
          </select>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-xl bg-[#131318] border border-zinc-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-200">
            <SlidersHorizontal className="w-4 h-4 text-orange-400" />
            <span>ตัวกรองสเปกและราคา</span>
          </div>

          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 text-xs w-full lg:w-auto">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full sm:w-auto bg-[#0b0b0e] border border-zinc-800 rounded-lg px-2.5 py-2 sm:py-1.5 text-zinc-200 focus:border-orange-500 outline-none"
            >
              <option value="all">หมวดหมู่: ทั้งหมด</option>
              <option value="handheld">เครื่องเกม Handheld</option>
              <option value="accessories">อุปกรณ์เสริม</option>
            </select>

            <select
              value={displayFilter}
              onChange={(e) => setDisplayFilter(e.target.value)}
              className="w-full sm:w-auto bg-[#0b0b0e] border border-zinc-800 rounded-lg px-2.5 py-2 sm:py-1.5 text-zinc-200 focus:border-orange-500 outline-none"
            >
              <option value="all">หน้าจอ: ทุกแบบ</option>
              <option value="oled">จอ OLED</option>
              <option value="high_hz">รีเฟรชเรต 120Hz / 144Hz</option>
            </select>

            <select
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value)}
              className="w-full sm:w-auto bg-[#0b0b0e] border border-zinc-800 rounded-lg px-2.5 py-2 sm:py-1.5 text-zinc-200 focus:border-orange-500 outline-none"
            >
              <option value="all">ราคา: ทั้งหมด</option>
              <option value="under20k">ต่ำกว่า ฿20,000</option>
              <option value="20k-30k">฿20,000 – ฿30,000</option>
              <option value="over30k">มากกว่า ฿30,000</option>
            </select>

            <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0b0b0e] border border-zinc-800 cursor-pointer text-zinc-300">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="accent-orange-500"
              />
              <span>มีสินค้าพร้อมส่ง</span>
            </label>

            {(selectedBrand !== "all" ||
              selectedCategory !== "all" ||
              displayFilter !== "all" ||
              priceRange !== "all" ||
              inStockOnly ||
              searchQuery) && (
              <button
                onClick={clearFilters}
                className="px-2.5 py-1.5 rounded-lg text-zinc-400 hover:text-orange-400 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>ล้างตัวกรอง</span>
              </button>
            )}
          </div>
        </div>

        {/* Brand Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-zinc-800/80">
          <button
            onClick={() => setSelectedBrand("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              selectedBrand === "all"
                ? "bg-orange-500 text-zinc-950"
                : "bg-[#0b0b0e] text-zinc-400 border border-zinc-800 hover:text-white"
            }`}
          >
            ทุกแบรนด์
          </button>
          {availableBrands.map((b) => {
            const active = selectedBrand.toLowerCase() === b.name.toLowerCase();
            return (
              <button
                key={b.name}
                onClick={() => setSelectedBrand(b.name)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-orange-500 text-zinc-950"
                    : "bg-[#0b0b0e] text-zinc-400 border border-zinc-800 hover:text-white"
                }`}
              >
                {b.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="p-14 rounded-xl bg-[#131318] border border-zinc-800 text-center space-y-3">
          <p className="text-base font-bold text-white">ไม่พบสินค้าที่ตรงกับตัวกรอง</p>
          <p className="text-xs text-zinc-400">
            ลองเปลี่ยนเงื่อนไขการค้นหา หรือล้างตัวกรองเพื่อดูสินค้าทั้งหมด
          </p>
          <Button variant="outline" size="sm" onClick={clearFilters}>
            แสดงสินค้าทั้งหมด
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
        </div>
      }
    >
      <ProductCatalogContent />
    </Suspense>
  );
}
