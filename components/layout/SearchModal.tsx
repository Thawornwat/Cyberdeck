"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { Search, X, Star, ArrowRight, TrendingUp, Package } from "lucide-react";
import { ProductData } from "@/lib/products-data";
import { formatPrice } from "@/lib/utils";

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ProductData[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const trendingSearches = [
    "ROG Ally X",
    "Steam Deck OLED",
    "Legion Go",
    "AYANEO",
    "Dock",
  ];

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setResults([]);
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [isOpen]);

  const searchProducts = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([]);
      setSelectedIndex(0);
      return;
    }

    try {
      const res = await fetch(
        `/api/products?search=${encodeURIComponent(searchQuery.trim())}`
      );
      if (res.ok) {
        const json = await res.json();
        setResults(json.data || []);
      } else {
        setResults([]);
      }
    } catch {
      setResults([]);
    }
    setSelectedIndex(0);
  }, []);

  const handleQueryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newQuery = e.target.value;
    setQuery(newQuery);
    searchProducts(newQuery);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(prev + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === "Enter" && results[selectedIndex]) {
      onClose();
      window.location.href = `/products/${results[selectedIndex].slug}`;
    } else if (e.key === "Escape") {
      onClose();
    }
  };

  const handleSuggestionClick = (term: string) => {
    setQuery(term);
    searchProducts(term);
  };

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="fixed inset-x-0 top-[12vh] z-50 mx-auto max-w-2xl px-4">
        <div className="rounded-xl bg-[#131318] border border-zinc-800 shadow-2xl overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-3.5 border-b border-zinc-800">
            <Search className="w-5 h-5 text-orange-400 flex-shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={handleQueryChange}
              onKeyDown={handleKeyDown}
              placeholder="ค้นหารุ่นสินค้า, แบรนด์, ชิปเซ็ต (เช่น Z1 Extreme, OLED)..."
              className="flex-1 bg-transparent text-sm text-white placeholder:text-zinc-500 outline-none"
            />
            {query && (
              <button
                onClick={() => {
                  setQuery("");
                  setResults([]);
                  inputRef.current?.focus();
                }}
                className="p-1 rounded-md hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <kbd className="hidden sm:inline-flex px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-[10px] text-zinc-400 font-mono">
              ESC
            </kbd>
          </div>

          <div className="max-h-[55vh] overflow-y-auto">
            {query.trim() ? (
              results.length > 0 ? (
                <div className="p-2.5 space-y-1">
                  <div className="px-3 py-1 text-[11px] text-zinc-500 uppercase tracking-wider font-semibold">
                    ผลการค้นหา ({results.length} รายการ)
                  </div>
                  {results.map((product, index) => (
                    <Link
                      key={product.id}
                      href={`/products/${product.slug}`}
                      onClick={onClose}
                      className={`flex items-center gap-3.5 px-3 py-2.5 rounded-lg transition-colors group ${
                        selectedIndex === index
                          ? "bg-orange-500/10 border border-orange-500/30"
                          : "hover:bg-zinc-900 border border-transparent"
                      }`}
                      onMouseEnter={() => setSelectedIndex(index)}
                    >
                      <div className="w-12 h-12 rounded-lg bg-zinc-900 border border-zinc-800 p-1.5 flex-shrink-0 overflow-hidden">
                        <img
                          src={product.images[0]}
                          alt={product.name}
                          className="w-full h-full object-contain"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-white truncate">
                            {product.name}
                          </h4>
                          {!product.inStock && (
                            <span className="px-1.5 py-0.5 rounded bg-red-500/10 border border-red-500/30 text-[10px] text-red-400 font-semibold">
                              สินค้าหมด
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs text-orange-400 font-mono font-bold">
                            {formatPrice(product.price)}
                          </span>
                          {product.originalPrice && (
                            <span className="text-[11px] text-zinc-500 line-through font-mono">
                              {formatPrice(product.originalPrice)}
                            </span>
                          )}
                          {product.reviewsCount > 0 && (
                            <span className="flex items-center gap-0.5 text-[11px] text-amber-400 font-mono">
                              <Star className="w-3 h-3 fill-amber-400" />
                              {product.rating}
                            </span>
                          )}
                        </div>
                      </div>

                      <ArrowRight
                        className={`w-4 h-4 flex-shrink-0 transition-colors ${
                          selectedIndex === index
                            ? "text-orange-400"
                            : "text-zinc-600"
                        }`}
                      />
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="p-10 text-center space-y-2">
                  <Search className="w-8 h-8 text-zinc-700 mx-auto" />
                  <p className="text-sm font-semibold text-zinc-300">
                    ไม่พบสินค้าที่ตรงกับ &quot;{query}&quot;
                  </p>
                  <p className="text-xs text-zinc-500">
                    ลองค้นหาด้วยชื่อรุ่น แบรนด์ หรือหน่วยประมวลผล
                  </p>
                </div>
              )
            ) : (
              <div className="p-4 space-y-4">
                <div>
                  <div className="flex items-center gap-2 px-1 py-1 text-[11px] text-zinc-400 uppercase tracking-wider font-semibold">
                    <TrendingUp className="w-3.5 h-3.5 text-orange-400" />
                    <span>คำค้นหายอดนิยม</span>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {trendingSearches.map((term) => (
                      <button
                        key={term}
                        onClick={() => handleSuggestionClick(term)}
                        className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 hover:text-orange-400 hover:border-orange-500/40 transition-colors cursor-pointer"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-zinc-800">
                  <Link
                    href="/products"
                    onClick={onClose}
                    className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-zinc-900 transition-colors group"
                  >
                    <span className="text-xs text-zinc-300 group-hover:text-orange-400 flex items-center gap-2 font-semibold">
                      <Package className="w-3.5 h-3.5 text-orange-400" />
                      เปิดดูแค็ตตาล็อกสินค้าทั้งหมด
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-orange-400" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
