"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Scale, X, ShoppingCart, Loader2, BarChart3 } from "lucide-react";
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  Tooltip,
} from "recharts";
import { ProductData } from "@/lib/products-data";
import { formatPrice } from "@/lib/utils";
import { useCartStore } from "@/lib/cart-store";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const CHART_COLORS = ["#f97316", "#facc15", "#e4e4e7"];

function CompareContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { data: session, status } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "ADMIN";
  const initialP1 = searchParams.get("p1") || "";
  const initialP2 = searchParams.get("p2") || "";

  const [products, setProducts] = useState<ProductData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const addItem = useCartStore((state) => state.addItem);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/products", { cache: "no-store" });
        const data = await res.json();
        if (data.success && Array.isArray(data.data)) {
          const list: ProductData[] = data.data;
          setProducts(list);

          if (list.length > 0) {
            const p1 = list.find((p) => p.slug === initialP1 || p.id === initialP1) || list[0];
            const p2 =
              list.find((p) => p.slug === initialP2 || p.id === initialP2) ||
              list[1] ||
              list[0];
            const ids = [p1.id];
            if (p2.id !== p1.id) ids.push(p2.id);
            setSelectedIds(ids);
          }
        }
      } catch (err) {
        console.error("Failed to load compare products:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [initialP1, initialP2]);

  const selectedProducts = selectedIds
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean) as ProductData[];

  const handleAddModel = (id: string) => {
    if (!id) return;
    if (selectedIds.length >= 3) {
      toast.error("เปรียบเทียบได้สูงสุดพร้อมกัน 3 รุ่น");
      return;
    }
    if (!selectedIds.includes(id)) {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleRemoveModel = (id: string) => {
    if (selectedIds.length <= 1) {
      toast.error("ต้องมีอย่างน้อย 1 รุ่นเพื่อเปรียบเทียบ");
      return;
    }
    setSelectedIds(selectedIds.filter((item) => item !== id));
  };

  const handleAddToCart = async (product: ProductData) => {
    if (isAdmin) {
      toast.info("บัญชี Admin สามารถดูสินค้าได้อย่างเดียว ไม่สามารถสั่งซื้อได้");
      return;
    }
    if (status !== "authenticated") {
      toast.error("กรุณาเข้าสู่ระบบหรือสมัครสมาชิกก่อนเพิ่มสินค้าลงตะกร้า");
      router.push("/login?callbackUrl=/compare");
      return;
    }
    if (!product.inStock) {
      toast.error("สินค้านี้หมดสต็อกชั่วคราว");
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
      router.push("/login?callbackUrl=/compare");
      return;
    }
    if (!res.ok) {
      toast.error(res.error || "ไม่สามารถเพิ่มสินค้าลงตะกร้าได้");
      return;
    }
    toast.success(`เพิ่ม "${product.name}" ลงตะกร้าแล้ว`);
  };

  const radarData = [
    {
      metric: "เล่นเกม",
      ...Object.fromEntries(selectedProducts.map((p) => [p.name, p.perfGaming])),
    },
    {
      metric: "แบตเตอรี่",
      ...Object.fromEntries(selectedProducts.map((p) => [p.name, p.perfBattery])),
    },
    {
      metric: "พกพาสะดวก",
      ...Object.fromEntries(selectedProducts.map((p) => [p.name, p.perfPortable])),
    },
    {
      metric: "ระบายความร้อน",
      ...Object.fromEntries(selectedProducts.map((p) => [p.name, p.perfCooling])),
    },
    {
      metric: "ความคุ้มค่า",
      ...Object.fromEntries(selectedProducts.map((p) => [p.name, p.perfValue])),
    },
  ];

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
        <p className="text-xs text-zinc-400 font-mono">กำลังโหลดข้อมูลเปรียบเทียบ...</p>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-4">
        <Scale className="w-10 h-10 text-orange-400 mx-auto" />
        <h2 className="text-2xl font-bold text-white">ยังไม่มีรายการสินค้าสำหรับเปรียบเทียบ</h2>
        <Link href="/products">
          <Button variant="default" size="sm">
            กลับไปที่แค็ตตาล็อก
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white font-display">
            เปรียบเทียบสเปกเครื่อง (สูงสุด 3 รุ่น)
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            เลือกเครื่องที่สนใจเพื่อเทียบกราฟประสิทธิภาพและสเปกฮาร์ดแวร์แบบละเอียด
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value=""
            onChange={(e) => handleAddModel(e.target.value)}
            className="w-full md:w-auto bg-[#131318] border border-zinc-800 rounded-lg px-3.5 py-2 text-xs text-zinc-200 focus:outline-none focus:border-orange-500 cursor-pointer"
          >
            <option value="">+ เพิ่มรุ่นเพื่อเปรียบเทียบ</option>
            {products
              .filter((p) => !selectedIds.includes(p.id))
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({formatPrice(p.price)})
                </option>
              ))}
          </select>
        </div>
      </div>

      {/* Recharts Radar Chart */}
      {selectedProducts.length > 0 && (
        <div className="rounded-xl bg-[#131318] border border-zinc-800 p-6">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-4 h-4 text-orange-400" />
            <h2 className="text-sm font-bold text-white">
              กราฟเปรียบเทียบคะแนนประสิทธิภาพ (0–100)
            </h2>
          </div>
          <div className="h-[280px] sm:h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#27272a" />
                <PolarAngleAxis dataKey="metric" tick={{ fill: "#a1a1aa", fontSize: 12 }} />
                <PolarRadiusAxis
                  angle={30}
                  domain={[0, 100]}
                  tick={{ fill: "#71717a", fontSize: 10 }}
                />
                {selectedProducts.map((p, idx) => (
                  <Radar
                    key={p.id}
                    name={p.name}
                    dataKey={p.name}
                    stroke={CHART_COLORS[idx % CHART_COLORS.length]}
                    fill={CHART_COLORS[idx % CHART_COLORS.length]}
                    fillOpacity={0.2}
                    strokeWidth={2}
                  />
                ))}
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#131318",
                    borderColor: "#27272a",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Comparison Table */}
      <div className="rounded-xl bg-[#131318] border border-zinc-800 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left border-collapse">
          <thead>
            <tr className="border-b border-zinc-800">
              <th className="p-5 w-48 text-xs font-bold uppercase text-zinc-400 align-top">
                หัวข้อเปรียบเทียบ
              </th>
              {selectedProducts.map((product) => (
                <th key={product.id} className="p-5 align-top min-w-[210px] border-l border-zinc-800/80">
                  <div className="space-y-3 relative">
                    {selectedIds.length > 1 && (
                      <button
                        onClick={() => handleRemoveModel(product.id)}
                        className="absolute -top-1 -right-1 p-1 rounded-md bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-red-400 cursor-pointer"
                        title="นำออก"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <Link
                      href={`/products/${product.slug}`}
                      className="block aspect-[4/3] rounded-lg bg-[#0b0b0e] border border-zinc-800 p-3 flex items-center justify-center"
                    >
                      <img
                        src={product.images?.[0] || "/logo.png"}
                        alt={product.name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = "/logo.png";
                        }}
                        className="max-h-full max-w-full object-contain"
                      />
                    </Link>

                    <div>
                      <span className="text-[11px] font-mono text-orange-400 uppercase">
                        {product.brand}
                      </span>
                      <Link
                        href={`/products/${product.slug}`}
                        className="block text-sm font-bold text-white hover:text-orange-400 mt-0.5"
                      >
                        {product.name}
                      </Link>
                      <div className="text-lg font-bold text-orange-400 font-mono mt-1">
                        {formatPrice(product.price)}
                      </div>
                    </div>

                    {isAdmin ? (
                      <Link href={`/products/${product.slug}`}>
                        <Button size="sm" variant="outline" className="w-full text-xs">
                          ดูรายละเอียด
                        </Button>
                      </Link>
                    ) : (
                      <Button
                        size="sm"
                        variant={product.inStock ? "default" : "secondary"}
                        disabled={!product.inStock}
                        onClick={() => handleAddToCart(product)}
                        className="w-full gap-1.5 text-xs"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>{product.inStock ? "ใส่ตะกร้า" : "หมดสต็อก"}</span>
                      </Button>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800 text-xs">
            {[
              ["สถานะสต็อก", (p: ProductData) => (p.inStock ? `พร้อมส่ง (${p.stockCount})` : "สินค้าหมด")],
              ["หน่วยประมวลผล (CPU)", (p: ProductData) => p.specs.processor],
              ["กราฟิก (GPU)", (p: ProductData) => p.specs.gpu],
              ["หน่วยความจำ (RAM)", (p: ProductData) => p.specs.ram],
              ["ความจุ (Storage)", (p: ProductData) => p.specs.storage],
              ["หน้าจอ (Display)", (p: ProductData) => p.specs.display],
              ["แบตเตอรี่ (Battery)", (p: ProductData) => p.specs.battery],
              ["น้ำหนัก", (p: ProductData) => p.specs.weight],
              ["ระบบปฏิบัติการ", (p: ProductData) => p.specs.os],
              ["พอร์ตเชื่อมต่อ", (p: ProductData) => p.specs.ports],
            ].map(([label, getter], idx) => (
              <tr key={label as string} className={idx % 2 === 0 ? "bg-[#0e0e12]" : ""}>
                <td className="py-3.5 px-5 font-semibold text-zinc-400">{label as string}</td>
                {selectedProducts.map((p) => (
                  <td key={p.id} className="py-3.5 px-5 text-zinc-200 font-mono border-l border-zinc-800/80">
                    {(getter as (p: ProductData) => string)(p)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
        </div>
      }
    >
      <CompareContent />
    </Suspense>
  );
}
