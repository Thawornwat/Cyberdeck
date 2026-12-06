"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Package,
  Clock,
  ExternalLink,
  ArrowLeft,
  RotateCcw,
  Truck,
  User,
  Loader2,
} from "lucide-react";
import { formatPrice, formatDate } from "@/lib/utils";
import { useCartStore } from "@/lib/cart-store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AdminViewOnlyNotice } from "@/components/admin/AdminViewOnlyNotice";
import { toast } from "sonner";

interface OrderItem {
  id: string;
  productId: string;
  name: string;
  price: number;
  quantity: number;
  product?: {
    id: string;
    slug: string;
    stock: number;
    price: number;
    salePrice?: number | null;
    images?: Array<{ url: string }>;
  } | null;
}

interface UserOrder {
  id: string;
  orderNumber: string;
  totalAmount: number;
  paymentStatus: string;
  orderStatus: string;
  trackingNumber?: string | null;
  courier?: string | null;
  createdAt: string;
  items: OrderItem[];
}

export default function CustomerOrdersPage() {
  const { data: session, status } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "ADMIN";
  const [orders, setOrders] = useState<UserOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const addItem = useCartStore((state) => state.addItem);
  const setIsCartOpen = useCartStore((state) => state.setIsOpen);

  useEffect(() => {
    async function loadOrders() {
      if (status === "unauthenticated" || isAdmin) {
        setLoading(false);
        return;
      }
      if (status !== "authenticated") return;

      try {
        const res = await fetch("/api/orders", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (data.orders) setOrders(data.orders);
        }
      } catch (err) {
        console.error("Failed to load user orders:", err);
      } finally {
        setLoading(false);
      }
    }

    loadOrders();
  }, [status]);

  const handleReorder = async (order: UserOrder) => {
    if (!order.items || order.items.length === 0) return;

    let addedCount = 0;
    for (const item of order.items) {
      const p = item.product;
      if (!p || p.stock <= 0) continue;

      const hasDiscount = p.salePrice && p.salePrice > 0 && p.salePrice < p.price;
      const unitPrice = hasDiscount ? Number(p.salePrice) : Number(p.price);

      const res = await addItem(
        {
          id: `${p.id}-base`,
          productId: p.id,
          name: item.name,
          slug: p.slug,
          price: unitPrice,
          image: p.images?.[0]?.url || "/logo.png",
          stock: p.stock,
        },
        Math.min(item.quantity, p.stock)
      );
      if (res.ok) addedCount++;
    }

    if (addedCount > 0) {
      toast.success("เพิ่มสินค้าจากคำสั่งซื้อเดิมลงตะกร้าแล้ว");
      setIsCartOpen(true);
    } else {
      toast.error("สินค้าในคำสั่งซื้อนี้หมดสต็อกแล้ว");
    }
  };

  if (status === "loading" || (!isAdmin && loading)) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
        <p className="text-xs text-zinc-400 font-mono">กำลังโหลดคำสั่งซื้อ...</p>
      </div>
    );
  }

  if (isAdmin) {
    return <AdminViewOnlyNotice featureLabel="หน้าคำสั่งซื้อของลูกค้า" />;
  }

  if (status === "unauthenticated" || !session?.user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <User className="w-10 h-10 text-zinc-500 mx-auto" />
        <h2 className="text-xl font-bold text-white">กรุณาเข้าสู่ระบบ</h2>
        <p className="text-xs text-zinc-400">
          เข้าสู่ระบบด้วยบัญชี Google เพื่อดูประวัติการสั่งซื้อของคุณ
        </p>
        <Link href="/login?callbackUrl=/profile/orders">
          <Button variant="default">เข้าสู่ระบบด้วย Google</Button>
        </Link>
      </div>
    );
  }

  const getOrderBadge = (orderStatus: string) => {
    switch (orderStatus) {
      case "DELIVERED":
        return <Badge variant="success">จัดส่งสำเร็จ</Badge>;
      case "SHIPPED":
        return <Badge variant="orange">กำลังจัดส่ง</Badge>;
      case "PROCESSING":
        return <Badge variant="orange">กำลังเตรียมพัสดุ</Badge>;
      case "CANCELLED":
        return <Badge variant="destructive">ยกเลิก</Badge>;
      default:
        return <Badge variant="outline">รอดำเนินการ</Badge>;
    }
  };

  const getPaymentBadge = (paymentStatus: string) => {
    if (paymentStatus === "PAID") return <Badge variant="success">ชำระแล้ว</Badge>;
    if (paymentStatus === "VERIFYING") return <Badge variant="orange">รอตรวจสลิป</Badge>;
    if (paymentStatus === "REJECTED") return <Badge variant="destructive">สลิปไม่ผ่าน</Badge>;
    return <Badge variant="outline">รอชำระ</Badge>;
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/profile"
          className="p-2 rounded-lg bg-[#131318] border border-zinc-800 text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-white font-display">
            ประวัติคำสั่งซื้อของฉัน
          </h1>
          <p className="text-xs text-zinc-400">
            ทั้งหมด {orders.length} รายการ
          </p>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="p-12 rounded-xl bg-[#131318] border border-zinc-800 text-center space-y-4">
          <Package className="w-10 h-10 text-zinc-600 mx-auto" />
          <h2 className="text-lg font-bold text-white">ยังไม่มีประวัติคำสั่งซื้อ</h2>
          <Link href="/products">
            <Button variant="default" size="sm">
              เลือกดูสินค้า
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="p-5 rounded-xl bg-[#131318] border border-zinc-800 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-800">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-sm text-white">
                      {order.orderNumber}
                    </span>
                    {getOrderBadge(order.orderStatus)}
                    {getPaymentBadge(order.paymentStatus)}
                  </div>
                  <div className="text-[11px] text-zinc-400 flex items-center gap-1.5">
                    <Clock className="w-3 h-3" />
                    <span>{formatDate(order.createdAt)}</span>
                    {order.trackingNumber && (
                      <span className="text-orange-400 font-mono ml-2 inline-flex items-center gap-1">
                        <Truck className="w-3 h-3" />
                        {order.courier ? `${order.courier}: ` : ""}
                        {order.trackingNumber}
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-lg font-bold text-orange-400 font-mono">
                    {formatPrice(order.totalAmount)}
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between text-zinc-300"
                  >
                    <span>
                      {item.name}{" "}
                      <span className="text-zinc-500 font-mono">x{item.quantity}</span>
                    </span>
                    <span className="font-mono text-zinc-200">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-zinc-800">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleReorder(order)}
                  className="gap-1.5 text-xs"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>สั่งซื้อซ้ำ</span>
                </Button>
                <Link href={`/order/${order.orderNumber}`}>
                  <Button variant="default" size="sm" className="gap-1.5 text-xs">
                    <span>ดูรายละเอียด / สลิป / พัสดุ</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
