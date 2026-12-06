"use client";

import React, { use, useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Package,
  Truck,
  MapPin,
  Clock,
  Copy,
  Receipt,
  QrCode,
  Upload,
  Loader2,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatPrice, formatDate } from "@/lib/utils";
import { toast } from "sonner";

interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  product?: {
    id: string;
    slug: string;
    images?: Array<{ url: string }>;
  } | null;
}

interface OrderData {
  id: string;
  orderNumber: string;
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  paymentSlipUrl?: string | null;
  trackingNumber?: string | null;
  courier?: string | null;
  shippingAddress: string;
  note?: string | null;
  createdAt: string;
  items: OrderItem[];
}

export default function OrderTrackingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const orderId = resolvedParams.id;

  const [order, setOrder] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [uploadingSlip, setUploadingSlip] = useState(false);

  const fetchOrder = useCallback(async () => {
    try {
      const res = await fetch(`/api/orders/${orderId}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.order) {
          setOrder(data.order);
          setErrorMsg("");
        }
      } else {
        const err = await res.json().catch(() => ({}));
        setErrorMsg(err.error || "ไม่สามารถดูข้อมูลคำสั่งซื้อนี้ได้");
      }
    } catch {
      setErrorMsg("เกิดข้อผิดพลาดในการเชื่อมต่อ");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const handleUploadSlip = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !order) return;

    setUploadingSlip(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "slips");

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok || !uploadData.url) {
        toast.error(uploadData.error || "อัปโหลดสลิปไม่สำเร็จ");
        return;
      }

      const patchRes = await fetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentSlipUrl: uploadData.url }),
      });

      if (patchRes.ok) {
        toast.success("ส่งสลิปโอนเงินเรียบร้อยแล้ว รอแอดมินตรวจสอบ");
        fetchOrder();
      } else {
        toast.error("ไม่สามารถบันทึกสลิปในคำสั่งซื้อได้");
      }
    } catch {
      toast.error("เกิดข้อผิดพลาดในการอัปโหลด");
    } finally {
      setUploadingSlip(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
        <p className="text-xs text-zinc-400 font-mono">กำลังโหลดคำสั่งซื้อ...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-xl font-bold text-white">
          {errorMsg || "ไม่พบข้อมูลคำสั่งซื้อ"}
        </h2>
        <p className="text-xs text-zinc-400">
          กรุณาตรวจสอบว่าคุณเข้าสู่ระบบด้วยบัญชีที่เป็นเจ้าของคำสั่งซื้อนี้
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/profile/orders">
            <Button variant="default" size="sm">
              ดูคำสั่งซื้อของฉัน
            </Button>
          </Link>
          <Link href="/login">
            <Button variant="outline" size="sm">
              เข้าสู่ระบบ
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const stepIndex =
    order.orderStatus === "DELIVERED"
      ? 3
      : order.orderStatus === "SHIPPED"
      ? 2
      : order.orderStatus === "PROCESSING" || order.paymentStatus === "PAID"
      ? 1
      : 0;

  const steps = [
    { label: "สั่งซื้อสำเร็จ", icon: Receipt },
    { label: "ตรวจสลิป & แพ็คสินค้า", icon: Package },
    { label: "กำลังจัดส่ง", icon: Truck },
    { label: "จัดส่งสำเร็จ", icon: CheckCircle2 },
  ];

  const paymentBadge = () => {
    if (order.paymentStatus === "PAID")
      return <Badge variant="success">ชำระเงินแล้ว</Badge>;
    if (order.paymentStatus === "VERIFYING")
      return <Badge variant="orange">รอแอดมินตรวจสลิป</Badge>;
    if (order.paymentStatus === "REJECTED")
      return <Badge variant="destructive">สลิปไม่ผ่าน / โปรดอัปโหลดใหม่</Badge>;
    return <Badge variant="outline">รอชำระเงิน</Badge>;
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/profile/orders"
            className="p-2 rounded-lg bg-[#131318] border border-zinc-800 text-zinc-400 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold text-white font-mono">
                {order.orderNumber}
              </h1>
              {paymentBadge()}
            </div>
            <p className="text-xs text-zinc-400 mt-0.5 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>สั่งซื้อเมื่อ {formatDate(order.createdAt)}</span>
            </p>
          </div>
        </div>

        {order.trackingNumber && (
          <button
            onClick={() => {
              navigator.clipboard.writeText(order.trackingNumber || "");
              toast.success("คัดลอกหมายเลขพัสดุแล้ว");
            }}
            className="px-3.5 py-2 rounded-lg bg-[#131318] border border-orange-500/40 text-xs font-mono text-orange-300 flex items-center gap-2 cursor-pointer hover:bg-orange-500/10"
          >
            <Truck className="w-4 h-4 text-orange-400" />
            <span>
              {order.courier ? `${order.courier}: ` : "Tracking: "}
              {order.trackingNumber}
            </span>
            <Copy className="w-3.5 h-3.5 text-zinc-400" />
          </button>
        )}
      </div>

      {/* Stepper */}
      {order.orderStatus !== "CANCELLED" && (
        <div className="p-6 rounded-xl bg-[#131318] border border-zinc-800">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {steps.map((s, idx) => {
              const Icon = s.icon;
              const active = idx <= stepIndex;
              return (
                <div
                  key={s.label}
                  className={`p-3.5 rounded-lg border flex items-center gap-3 ${
                    active
                      ? "bg-orange-500/10 border-orange-500/40 text-orange-300"
                      : "bg-[#0b0b0e] border-zinc-800 text-zinc-500"
                  }`}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  <span className="text-xs font-semibold">{s.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Items & Shipping */}
        <div className="md:col-span-7 space-y-6">
          <div className="p-6 rounded-xl bg-[#131318] border border-zinc-800 space-y-4">
            <h2 className="text-sm font-bold text-white">รายการสินค้า</h2>
            <div className="space-y-3">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 pb-3 border-b border-zinc-800 last:border-0 last:pb-0 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-lg bg-[#0b0b0e] border border-zinc-800 p-1 flex-shrink-0 flex items-center justify-center">
                      <img
                        src={item.product?.images?.[0]?.url || "/logo.png"}
                        alt={item.name}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-zinc-100 truncate">
                        {item.name}
                      </div>
                      <div className="text-zinc-400 font-mono">
                        {formatPrice(item.price)} x {item.quantity}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono font-bold text-zinc-100">
                    {formatPrice(item.price * item.quantity)}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-zinc-800 space-y-1.5 text-xs text-zinc-400">
              <div className="flex justify-between">
                <span>ยอดรวมสินค้า</span>
                <span className="font-mono text-zinc-200">{formatPrice(order.subtotal)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-orange-400">
                  <span>ส่วนลด</span>
                  <span className="font-mono">- {formatPrice(order.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-white pt-2 border-t border-zinc-800">
                <span>ยอดชำระสุทธิ</span>
                <span className="text-orange-400 font-mono">
                  {formatPrice(order.totalAmount)}
                </span>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-xl bg-[#131318] border border-zinc-800 space-y-2">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-orange-400" />
              <span>ที่อยู่จัดส่ง</span>
            </h2>
            <p className="text-xs text-zinc-300 whitespace-pre-line leading-relaxed">
              {order.shippingAddress}
            </p>
            {order.note && (
              <p className="text-xs text-zinc-400 pt-2 border-t border-zinc-800">
                หมายเหตุ: {order.note}
              </p>
            )}
          </div>
        </div>

        {/* Slip & Payment Status */}
        <div className="md:col-span-5">
          <div className="p-6 rounded-xl bg-[#131318] border border-zinc-800 space-y-4">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <QrCode className="w-4 h-4 text-orange-400" />
              <span>หลักฐานการโอนเงิน (PromptPay)</span>
            </h2>

            {order.paymentSlipUrl ? (
              <div className="space-y-3">
                <div className="rounded-lg overflow-hidden border border-zinc-800 bg-[#0b0b0e] p-2 flex justify-center">
                  <img
                    src={order.paymentSlipUrl}
                    alt="Payment Slip"
                    className="max-h-72 object-contain rounded"
                  />
                </div>
                {order.paymentStatus !== "PAID" && (
                  <label className="block text-center text-xs text-orange-400 hover:underline cursor-pointer font-semibold">
                    {uploadingSlip ? "กำลังอัปโหลด..." : "อัปโหลดสลิปใหม่"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadSlip}
                      disabled={uploadingSlip}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center gap-2 p-8 rounded-xl border border-dashed border-zinc-700 hover:border-orange-500/60 bg-[#0b0b0e] cursor-pointer text-center">
                {uploadingSlip ? (
                  <Loader2 className="w-6 h-6 text-orange-400 animate-spin" />
                ) : (
                  <Upload className="w-6 h-6 text-orange-400" />
                )}
                <span className="text-xs font-semibold text-zinc-200">
                  {uploadingSlip ? "กำลังอัปโหลดสลิป..." : "อัปโหลดรูปสลิปโอนเงิน"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadSlip}
                  disabled={uploadingSlip}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
