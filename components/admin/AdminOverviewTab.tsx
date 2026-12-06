"use client";

import React, { useMemo } from "react";
import {
  TrendingUp,
  Clock,
  AlertTriangle,
  Users,
  ShoppingBag,
  Truck,
  CheckCircle2,
  Package,
  Flame,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { AdminOrder, RawAdminProduct, UserItem } from "./types";
import { formatPrice, formatDate } from "@/lib/utils";
import { verifyStoredOrderShippingText } from "@/lib/shipping-validator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface AdminOverviewTabProps {
  orders: AdminOrder[];
  products: RawAdminProduct[];
  users: UserItem[];
  onGoToOrders: () => void;
  onGoToProducts: () => void;
  onGoToUsers?: () => void;
}

export function AdminOverviewTab({
  orders,
  products,
  users,
  onGoToOrders,
  onGoToProducts,
  onGoToUsers,
}: AdminOverviewTabProps) {
  const paidRevenue = useMemo(
    () =>
      orders
        .filter((o) => o.paymentStatus === "PAID")
        .reduce((sum, o) => sum + o.totalAmount, 0),
    [orders]
  );

  const pendingSlipOrders = useMemo(
    () => orders.filter((o) => o.paymentStatus === "VERIFYING").length,
    [orders]
  );

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.stock <= 3).sort((a, b) => a.stock - b.stock),
    [products]
  );

  const activeSaleProducts = useMemo(() => {
    const now = Date.now();
    return products.filter((p) => {
      if (!p.salePrice || p.salePrice <= 0 || p.salePrice >= p.price) return false;
      if (!p.saleEndsAt) return true;
      return new Date(p.saleEndsAt).getTime() > now;
    });
  }, [products]);

  const orderStatusCounts = useMemo(
    () => ({
      PENDING: orders.filter((o) => o.orderStatus === "PENDING").length,
      PROCESSING: orders.filter((o) => o.orderStatus === "PROCESSING").length,
      SHIPPED: orders.filter((o) => o.orderStatus === "SHIPPED").length,
      DELIVERED: orders.filter((o) => o.orderStatus === "DELIVERED").length,
    }),
    [orders]
  );

  const recentOrders = useMemo(() => orders.slice(0, 5), [orders]);

  const dailyChartData = useMemo(() => {
    const map = new Map<string, { date: string; revenue: number; orders: number }>();
    const recent = [...orders].reverse();
    recent.forEach((o) => {
      if (o.orderStatus === "CANCELLED") return;
      const d = new Date(o.createdAt).toLocaleDateString("th-TH", {
        day: "2-digit",
        month: "short",
      });
      const cur = map.get(d) || { date: d, revenue: 0, orders: 0 };
      cur.revenue += o.totalAmount;
      cur.orders += 1;
      map.set(d, cur);
    });
    return Array.from(map.values()).slice(-7);
  }, [orders]);

  return (
    <div className="space-y-8">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-6 sm:p-7 rounded-2xl bg-[#131318] border border-zinc-800 space-y-2.5">
          <div className="flex items-center justify-between text-sm text-zinc-400">
            <span>ยอดขายยืนยันชำระแล้ว</span>
            <TrendingUp className="w-5 h-5 text-orange-400" />
          </div>
          <div className="text-3xl sm:text-4xl font-bold text-orange-400 font-mono">
            {formatPrice(paidRevenue)}
          </div>
          <div className="text-xs sm:text-sm text-zinc-500">
            จากคำสั่งซื้อทั้งหมด {orders.length} รายการ
          </div>
        </div>

        <button
          type="button"
          onClick={onGoToOrders}
          className="p-6 sm:p-7 rounded-2xl bg-[#131318] border border-zinc-800 hover:border-orange-500/50 text-left space-y-2.5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-sm text-zinc-400">
            <span>รอตรวจสอบสลิปโอนเงิน</span>
            <Clock className="w-5 h-5 text-amber-400" />
          </div>
          <div className="text-3xl sm:text-4xl font-bold text-white font-mono">
            {pendingSlipOrders}
          </div>
          <div className="text-xs sm:text-sm text-orange-400 font-medium">
            คลิกเพื่อตรวจสลิป &rarr;
          </div>
        </button>

        <button
          type="button"
          onClick={onGoToProducts}
          className="p-6 sm:p-7 rounded-2xl bg-[#131318] border border-zinc-800 hover:border-orange-500/50 text-left space-y-2.5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-sm text-zinc-400">
            <span>สินค้าใกล้หมด / หมดสต็อก</span>
            <AlertTriangle className="w-5 h-5 text-red-400" />
          </div>
          <div className="text-3xl sm:text-4xl font-bold text-white font-mono">
            {lowStockProducts.length}
          </div>
          <div className="text-xs sm:text-sm text-zinc-500">
            จากสินค้าทั้งหมด {products.length} รุ่น
          </div>
        </button>

        <button
          type="button"
          onClick={onGoToUsers}
          className="p-6 sm:p-7 rounded-2xl bg-[#131318] border border-zinc-800 hover:border-orange-500/50 text-left space-y-2.5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-sm text-zinc-400">
            <span>สมาชิกในระบบ</span>
            <Users className="w-5 h-5 text-orange-400" />
          </div>
          <div className="text-3xl sm:text-4xl font-bold text-white font-mono">
            {users.length}
          </div>
          <div className="text-xs sm:text-sm text-zinc-500">บัญชีผู้ใช้ที่ลงทะเบียนแล้ว</div>
        </button>
      </div>

      {/* Order Fulfillment Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "รอดำเนินการ (PENDING)", value: orderStatusCounts.PENDING, icon: Clock, tone: "text-amber-400" },
          { label: "กำลังเตรียมของ (PROCESSING)", value: orderStatusCounts.PROCESSING, icon: Package, tone: "text-orange-400" },
          { label: "จัดส่งแล้ว (SHIPPED)", value: orderStatusCounts.SHIPPED, icon: Truck, tone: "text-sky-400" },
          { label: "ส่งถึงแล้ว (DELIVERED)", value: orderStatusCounts.DELIVERED, icon: CheckCircle2, tone: "text-emerald-400" },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <button
              key={stat.label}
              type="button"
              onClick={onGoToOrders}
              className="p-4 sm:p-5 rounded-2xl bg-[#131318] border border-zinc-800 hover:border-zinc-700 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
            >
              <div>
                <div className="text-xs text-zinc-400">{stat.label}</div>
                <div className="text-2xl font-bold font-mono text-white mt-1">
                  {stat.value}
                </div>
              </div>
              <Icon className={`w-6 h-6 flex-shrink-0 ${stat.tone}`} />
            </button>
          );
        })}
      </div>

      {/* Charts + Stock & Active Promo Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-6 sm:p-8 rounded-2xl bg-[#131318] border border-zinc-800 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-orange-400" />
              <span>ยอดคำสั่งซื้อรายวันล่าสุด</span>
            </h3>
            <span className="text-xs font-mono text-zinc-500">THB</span>
          </div>

          {dailyChartData.length === 0 ? (
            <div className="h-80 sm:h-96 flex items-center justify-center text-sm text-zinc-500">
              ยังไม่มีข้อมูลคำสั่งซื้อสำหรับแสดงกราฟ
            </div>
          ) : (
            <div className="h-80 sm:h-96 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="date" tick={{ fill: "#a1a1aa", fontSize: 13 }} />
                  <YAxis tick={{ fill: "#a1a1aa", fontSize: 13 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#131318",
                      borderColor: "#27272a",
                      borderRadius: "10px",
                      fontSize: "13px",
                    }}
                  />
                  <Bar dataKey="revenue" name="ยอดสั่งซื้อ (฿)" fill="#f97316" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-6">
          {/* Active Deals Summary */}
          <div className="p-6 rounded-2xl bg-[#131318] border border-zinc-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Flame className="w-5 h-5 text-orange-400" />
                <span>โปรโมชั่นลดราคา ({activeSaleProducts.length})</span>
              </h3>
              <button
                type="button"
                onClick={onGoToProducts}
                className="text-xs text-orange-400 hover:underline cursor-pointer"
              >
                ตั้งเวลาลดราคา &rarr;
              </button>
            </div>
            {activeSaleProducts.length === 0 ? (
              <p className="text-xs text-zinc-500 py-4 text-center">
                ยังไม่มีสินค้าลดราคาที่เปิดใช้งานอยู่
              </p>
            ) : (
              <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                {activeSaleProducts.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl bg-[#0b0b0e] border border-zinc-800 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-zinc-100 truncate">{p.name}</div>
                      <div className="text-[11px] text-zinc-500 font-mono mt-0.5">
                        {formatPrice(p.salePrice || p.price)} (ปกติ {formatPrice(p.price)})
                      </div>
                    </div>
                    <Badge variant="orange" className="font-mono text-[11px] flex-shrink-0">
                      {p.saleEndsAt
                        ? `ถึง ${new Date(p.saleEndsAt).toLocaleDateString("th-TH", {
                            day: "2-digit",
                            month: "short",
                          })} ${new Date(p.saleEndsAt).toLocaleTimeString("th-TH", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}`
                        : "ไม่จำกัดเวลา"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Low Stock Alerts */}
          <div className="p-6 rounded-2xl bg-[#131318] border border-zinc-800 space-y-4">
            <h3 className="text-base font-bold text-white">แจ้งเตือนสต็อกสินค้า</h3>
            {lowStockProducts.length === 0 ? (
              <p className="text-sm text-zinc-500 py-6 text-center">
                สินค้าทุกรุ่นมีสต็อกเพียงพอ
              </p>
            ) : (
              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {lowStockProducts.map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-xl bg-[#0b0b0e] border border-zinc-800 flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-zinc-100 truncate">{p.name}</div>
                      <div className="text-xs text-zinc-500 font-mono mt-0.5">{p.brand}</div>
                    </div>
                    <Badge variant={p.stock <= 0 ? "destructive" : "orange"} className="font-mono text-xs px-2.5 py-1">
                      {p.stock <= 0 ? "หมด" : `เหลือ ${p.stock}`}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Latest Orders Preview inside Dashboard */}
      <div className="p-6 sm:p-8 rounded-2xl bg-[#131318] border border-zinc-800 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-white">
              คำสั่งซื้อล่าสุด & ตรวจสอบข้อมูลจัดส่ง
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              แสดง 5 รายการล่าสุดพร้อมผลตรวจชื่อผู้รับ เบอร์โทร และที่อยู่จัดส่ง
            </p>
          </div>
          <Button variant="outline" size="default" onClick={onGoToOrders} className="gap-2 text-sm">
            <span>จัดการคำสั่งซื้อทั้งหมด</span>
            <ArrowRight className="w-4 h-4 text-orange-400" />
          </Button>
        </div>

        {recentOrders.length === 0 ? (
          <div className="py-10 text-center text-sm text-zinc-500">
            ยังไม่มีคำสั่งซื้อในระบบ
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-zinc-800 text-xs text-zinc-400 uppercase">
                <tr>
                  <th className="py-3 px-4">ออเดอร์</th>
                  <th className="py-3 px-4">ผู้รับ & ที่อยู่จัดส่ง</th>
                  <th className="py-3 px-4">ยอดรวม</th>
                  <th className="py-3 px-4">สถานะ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {recentOrders.map((order) => {
                  const shipCheck = verifyStoredOrderShippingText(order.shippingAddress);
                  return (
                    <tr key={order.id} className="hover:bg-zinc-900/40">
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-white">{order.orderNumber}</div>
                        <div className="text-xs text-zinc-500">{formatDate(order.createdAt)}</div>
                      </td>
                      <td className="py-3.5 px-4 max-w-md">
                        <div className="text-zinc-200 line-clamp-2 whitespace-pre-line text-xs sm:text-sm">
                          {order.shippingAddress}
                        </div>
                        <div className="mt-1">
                          {shipCheck.isComplete ? (
                            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>ที่อยู่จัดส่งครบถ้วน</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] text-amber-400">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>{shipCheck.reason}</span>
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-orange-400">
                        {formatPrice(order.totalAmount)}
                      </td>
                      <td className="py-3.5 px-4 space-x-1.5">
                        <Badge
                          variant={
                            order.paymentStatus === "PAID"
                              ? "success"
                              : order.paymentStatus === "VERIFYING"
                              ? "orange"
                              : "outline"
                          }
                          className="text-xs"
                        >
                          {order.paymentStatus}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {order.orderStatus}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
