"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  Tag,
  CheckCircle2,
  QrCode,
} from "lucide-react";
import { useCartStore } from "@/lib/cart-store";
import { formatPrice } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function CartDrawer() {
  const { data: session } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "ADMIN";

  const {
    items,
    isOpen,
    setIsOpen,
    updateQuantity,
    removeItem,
    getSubtotal,
    couponCode,
    discountAmount,
    applyCoupon,
    removeCoupon,
  } = useCartStore();

  const [inputCoupon, setInputCoupon] = useState("");
  const [couponError, setCouponError] = useState("");
  const [couponSuccess, setCouponSuccess] = useState("");
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);

  if (!isOpen || isAdmin) return null;

  const subtotal = getSubtotal();
  const freeShippingThreshold = 2000;
  const freeShippingProgress = Math.min(100, (subtotal / freeShippingThreshold) * 100);
  const shippingFee = subtotal >= freeShippingThreshold || subtotal === 0 ? 0 : 100;

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError("");
    setCouponSuccess("");

    const code = inputCoupon.trim().toUpperCase();
    if (!code) return;

    setIsApplyingCoupon(true);
    try {
      const res = await fetch("/api/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, amount: subtotal }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setCouponError(data.message || "โค้ดส่วนลดไม่ถูกต้อง หรือหมดอายุแล้ว");
        return;
      }

      applyCoupon(data.code, data.discount);
      setCouponSuccess(data.message || `ใช้โค้ด ${data.code} สำเร็จ`);
      setInputCoupon("");
    } catch {
      setCouponError("ไม่สามารถตรวจสอบโค้ดส่วนลดได้");
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm transition-opacity"
        onClick={() => setIsOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 sm:pl-10">
        <div className="w-screen max-w-full sm:max-w-md bg-[#131318] border-l border-zinc-800 text-zinc-100 flex flex-col shadow-2xl">
          {/* Header */}
          <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-orange-400" />
              <h2 className="text-base font-bold">ตะกร้าสินค้า</h2>
              <span className="text-[11px] bg-orange-500/10 text-orange-400 border border-orange-500/30 px-2 py-0.5 rounded-md font-mono font-semibold">
                {items.length} รายการ
              </span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free Shipping Progress */}
          <div className="px-6 py-3 bg-[#0e0e12] border-b border-zinc-800/80">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-zinc-400">
                {subtotal >= freeShippingThreshold ? (
                  <span className="text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> ได้รับสิทธิ์จัดส่งฟรีทั่วไทยแล้ว
                  </span>
                ) : (
                  <span>ซื้อเพิ่มอีก {formatPrice(freeShippingThreshold - subtotal)} เพื่อรับสิทธิ์ส่งฟรี</span>
                )}
              </span>
              <span className="text-zinc-500 font-mono text-[11px]">
                {Math.round(freeShippingProgress)}%
              </span>
            </div>
            <div className="w-full bg-zinc-800 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-orange-500 h-full transition-all duration-300"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>

          {/* Items List */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 text-zinc-500">
                <div className="w-14 h-14 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-4 text-zinc-500">
                  <ShoppingBag className="w-7 h-7" />
                </div>
                <p className="text-sm font-semibold text-zinc-200">ยังไม่มีสินค้าในตะกร้า</p>
                <p className="text-xs text-zinc-500 mt-1 max-w-xs">
                  เลือกดูเครื่องเล่นเกม PC Handheld หรืออุปกรณ์เสริมที่ต้องการได้เลย
                </p>
                <Link href="/products" onClick={() => setIsOpen(false)} className="mt-5">
                  <Button variant="outline" size="sm">
                    ดูสินค้าทั้งหมด
                  </Button>
                </Link>
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={`${item.productId}-${item.storageOption || "base"}-${item.ramOption || ""}`}
                  className="p-3.5 rounded-xl bg-[#0e0e12] border border-zinc-800 flex gap-3.5 items-center"
                >
                  <div className="w-16 h-16 rounded-lg bg-zinc-900 p-1.5 flex-shrink-0 border border-zinc-800 flex items-center justify-center">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <ShoppingBag className="w-5 h-5 text-zinc-600" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={() => setIsOpen(false)}
                      className="text-sm font-semibold text-zinc-100 hover:text-orange-400 truncate block"
                    >
                      {item.name}
                    </Link>
                    {item.storageOption && (
                      <span className="inline-block text-[11px] text-zinc-400 font-mono mt-0.5">
                        {item.storageOption}
                      </span>
                    )}
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-sm font-bold text-orange-400 font-mono">
                          {formatPrice(item.price)}
                        </span>
                        {item.originalPrice && item.originalPrice > item.price && (
                          <span className="text-[11px] text-zinc-500 line-through font-mono">
                            {formatPrice(item.originalPrice)}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center border border-zinc-700 rounded-md bg-zinc-900">
                        <button
                          onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                          className="w-6 h-6 flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-bold font-mono">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                          className="w-6 h-6 flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => removeItem(item.productId)}
                    className="p-1.5 text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
                    title="ลบออกจากตะกร้า"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Summary */}
          {items.length > 0 && (
            <div className="p-6 border-t border-zinc-800 bg-[#0e0e12] space-y-4">
              <div>
                {couponCode ? (
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-orange-500/10 border border-orange-500/30 text-xs">
                    <div className="flex items-center gap-2">
                      <Tag className="w-4 h-4 text-orange-400" />
                      <span className="font-mono font-bold text-orange-300">{couponCode}</span>
                      <span className="text-emerald-400 font-mono">
                        (-{formatPrice(discountAmount)})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        removeCoupon();
                        setCouponSuccess("");
                        setCouponError("");
                      }}
                      className="text-zinc-400 hover:text-red-400 text-xs underline cursor-pointer"
                    >
                      ยกเลิก
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="กรอกโค้ดส่วนลด..."
                        value={inputCoupon}
                        onChange={(e) => setInputCoupon(e.target.value.toUpperCase())}
                        className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs font-mono text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-orange-500"
                      />
                      <Button
                        type="submit"
                        variant="secondary"
                        size="sm"
                        disabled={isApplyingCoupon || !inputCoupon.trim()}
                        className="text-xs font-bold px-3"
                      >
                        {isApplyingCoupon ? "ตรวจสอบ..." : "ใช้โค้ด"}
                      </Button>
                    </div>
                    {couponError && <p className="text-[11px] text-red-400">{couponError}</p>}
                    {couponSuccess && (
                      <p className="text-[11px] text-emerald-400">{couponSuccess}</p>
                    )}
                  </form>
                )}
              </div>

              <div className="space-y-1.5 text-xs text-zinc-400">
                <div className="flex justify-between">
                  <span>ยอดรวมสินค้า</span>
                  <span className="font-mono text-zinc-200">{formatPrice(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-orange-400">
                    <span>ส่วนลด ({couponCode})</span>
                    <span className="font-mono">- {formatPrice(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>ค่าจัดส่ง</span>
                  <span className="text-emerald-400 font-semibold">
                    {shippingFee === 0 ? "ส่งฟรี" : formatPrice(shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-white pt-2 border-t border-zinc-800">
                  <span>ยอดชำระสุทธิ</span>
                  <span className="text-orange-400 font-mono text-lg">
                    {formatPrice(Math.max(0, subtotal - discountAmount + shippingFee))}
                  </span>
                </div>
              </div>

              <Link href="/checkout" onClick={() => setIsOpen(false)} className="block">
                <Button
                  variant="default"
                  size="lg"
                  className="w-full text-sm font-bold flex items-center justify-center gap-2"
                >
                  <span>ดำเนินการชำระเงิน</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500 text-center">
                <QrCode className="w-3.5 h-3.5 text-orange-400" />
                <span>ชำระเงินผ่าน PromptPay QR พร้อมระบบตรวจสลิป</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
