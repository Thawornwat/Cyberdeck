"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Scale, Zap, Battery, Monitor, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/utils";
import { ProductData } from "@/lib/products-data";

export function CompareTeaser() {
  const [products, setProducts] = useState<ProductData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/products", { cache: "no-store" });
        const data = await res.json();
        if (data.success && Array.isArray(data.data)) {
          setProducts(data.data.filter((p: ProductData) => p.category === "handheld"));
        }
      } catch (err) {
        console.error("Failed to load compare teaser products:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const p1 = products[0];
  const p2 = products[1];

  return (
    <section className="py-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="rounded-xl bg-[#131318] border border-zinc-800 p-6 sm:p-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-orange-400 uppercase tracking-wider font-semibold">
              <Scale className="w-3.5 h-3.5" />
              <span>Head-to-Head Spec Compare</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white font-display">
              เทียบสเปกเครื่องแบบหมัดต่อหมัด
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400">
              ดูความต่างของชิปเซ็ต จอแสดงผล แบตเตอรี่ และคะแนนประสิทธิภาพก่อนตัดสินใจซื้อ
            </p>
          </div>
          <Link href="/compare">
            <Button variant="default" size="default" className="gap-2">
              <span>เปิดตารางเปรียบเทียบ</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>

        {p1 && p2 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
            {[p1, p2].map((item, idx) => (
              <div
                key={item.id}
                className="p-6 rounded-xl bg-[#0b0b0e] border border-zinc-800 space-y-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-mono text-orange-400 font-bold uppercase">
                    {item.brand}
                  </span>
                  <span className="text-lg font-bold text-white font-mono">
                    {formatPrice(item.price)}
                  </span>
                </div>

                <Link href={`/products/${item.slug}`} className="block group">
                  <h3 className="text-lg font-bold text-zinc-100 group-hover:text-orange-400 transition-colors">
                    {item.name}
                  </h3>
                </Link>

                <div className="space-y-2.5 pt-2 text-xs">
                  <div className="flex items-center justify-between py-1.5 border-b border-zinc-800/70">
                    <span className="flex items-center gap-1.5 text-zinc-400">
                      <Zap className="w-3.5 h-3.5 text-orange-400" /> CPU
                    </span>
                    <span className="font-mono text-zinc-200 text-right truncate max-w-[60%]">
                      {item.specs.processor}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-zinc-800/70">
                    <span className="flex items-center gap-1.5 text-zinc-400">
                      <Monitor className="w-3.5 h-3.5 text-orange-400" /> Display
                    </span>
                    <span className="font-mono text-zinc-200 text-right truncate max-w-[60%]">
                      {item.specs.display}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-zinc-800/70">
                    <span className="flex items-center gap-1.5 text-zinc-400">
                      <Battery className="w-3.5 h-3.5 text-orange-400" /> Battery
                    </span>
                    <span className="font-mono text-zinc-200">{item.specs.battery}</span>
                  </div>

                  {/* Performance Score Bars */}
                  <div className="pt-2 space-y-2">
                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-zinc-400">คะแนนเล่นเกม</span>
                        <span className="font-mono text-orange-400 font-bold">
                          {item.perfGaming}/100
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${idx === 0 ? "bg-orange-500" : "bg-amber-400"}`}
                          style={{ width: `${Math.min(100, item.perfGaming)}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-zinc-400">คะแนนแบตเตอรี่</span>
                        <span className="font-mono text-zinc-200 font-bold">
                          {item.perfBattery}/100
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-zinc-400"
                          style={{ width: `${Math.min(100, item.perfBattery)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          !loading && (
            <div className="p-8 rounded-xl bg-[#0b0b0e] border border-zinc-800 text-center text-xs text-zinc-400">
              ต้องมีเครื่อง Handheld อย่างน้อย 2 รุ่นในระบบเพื่อแสดงตัวอย่างเปรียบเทียบ
            </div>
          )
        )}
      </div>
    </section>
  );
}
