"use client";

import React, { useMemo } from "react";
import {
  TrendingUp,
  Clock,
  AlertTriangle,
  Users,
  ShoppingBag,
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
import { formatPrice } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface AdminOverviewTabProps {
  orders: AdminOrder[];
  products: RawAdminProduct[];
  users: UserItem[];
  onGoToOrders: () => void;
  onGoToProducts: () => void;
}

export function AdminOverviewTab({
  orders,
  products,
  users,
  onGoToOrders,
  onGoToProducts,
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
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-[#131318] border border-zinc-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>ยอดขายยืนยันชำระแล้ว</span>
            <TrendingUp className="w-4 h-4 text-orange-400" />
          </div>
          <div className="text-2xl font-bold text-orange-400 font-mono">
            {formatPrice(paidRevenue)}
          </div>
          <div className="text-[11px] text-zinc-500">
            จากคำสั่งซื้อทั้งหมด {orders.length} รายการ
          </div>
        </div>

        <button
          type="button"
          onClick={onGoToOrders}
          className="p-5 rounded-xl bg-[#131318] border border-zinc-800 hover:border-orange-500/50 text-left space-y-2 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>รอตรวจสอบสลิปโอนเงิน</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono">
            {pendingSlipOrders}
          </div>
          <div className="text-[11px] text-orange-400">คลิกเพื่อตรวจสลิป &rarr;</div>
        </button>

        <button
          type="button"
          onClick={onGoToProducts}
          className="p-5 rounded-xl bg-[#131318] border border-zinc-800 hover:border-orange-500/50 text-left space-y-2 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>สินค้าใกล้หมด / หมดสต็อก</span>
            <AlertTriangle className="w-4 h-4 text-red-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono">
            {lowStockProducts.length}
          </div>
          <div className="text-[11px] text-zinc-500">
            จากสินค้าทั้งหมด {products.length} รุ่น
          </div>
        </button>

        <div className="p-5 rounded-xl bg-[#131318] border border-zinc-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>สมาชิกในระบบ</span>
            <Users className="w-4 h-4 text-orange-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono">
            {users.length}
          </div>
          <div className="text-[11px] text-zinc-500">บัญชีผู้ใช้ที่ลงทะเบียนแล้ว</div>
        </div>
      </div>

      {/* Charts + Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-6 rounded-xl bg-[#131318] border border-zinc-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-orange-400" />
              <span>ยอดคำสั่งซื้อรายวันล่าสุด</span>
            </h3>
            <span className="text-[11px] font-mono text-zinc-500">THB</span>
          </div>

          {dailyChartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-zinc-500">
              ยังไม่มีข้อมูลคำสั่งซื้อสำหรับแสดงกราฟ
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="date" tick={{ fill: "#a1a1aa", fontSize: 11 }} />
                  <YAxis tick={{ fill: "#a1a1aa", fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#131318",
                      borderColor: "#27272a",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="revenue" name="ยอดสั่งซื้อ (฿)" fill="#f97316" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 p-6 rounded-xl bg-[#131318] border border-zinc-800 space-y-4">
          <h3 className="text-sm font-bold text-white">แจ้งเตือนสต็อกสินค้า</h3>
          {lowStockProducts.length === 0 ? (
            <p className="text-xs text-zinc-500 py-8 text-center">
              สินค้าทุกรุ่นมีสต็อกเพียงพอ
            </p>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {lowStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="p-3 rounded-lg bg-[#0b0b0e] border border-zinc-800 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-zinc-100 truncate">{p.name}</div>
                    <div className="text-[11px] text-zinc-500 font-mono">{p.brand}</div>
                  </div>
                  <Badge variant={p.stock <= 0 ? "destructive" : "orange"} className="font-mono">
                    {p.stock <= 0 ? "หมด" : `เหลือ ${p.stock}`}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
