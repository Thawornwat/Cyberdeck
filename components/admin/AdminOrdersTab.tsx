"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  Eye,
  CheckCircle2,
  XCircle,
  Truck,
  Trash2,
  X,
} from "lucide-react";
import { AdminOrder } from "./types";
import { formatPrice, formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface AdminOrdersTabProps {
  orders: AdminOrder[];
  onRefresh: () => Promise<void>;
}

export function AdminOrdersTab({ orders, onRefresh }: AdminOrdersTabProps) {
  const [search, setSearch] = useState("");
  const [filterPayment, setFilterPayment] = useState<string>("ALL");
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);

  const [courierInput, setCourierInput] = useState("");
  const [trackingInput, setTrackingInput] = useState("");
  const [orderStatusInput, setOrderStatusInput] = useState("");
  const [paymentStatusInput, setPaymentStatusInput] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (filterPayment !== "ALL" && o.paymentStatus !== filterPayment) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          o.orderNumber.toLowerCase().includes(q) ||
          (o.user?.name || "").toLowerCase().includes(q) ||
          (o.user?.email || "").toLowerCase().includes(q) ||
          (o.trackingNumber || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, search, filterPayment]);

  const openOrderModal = (order: AdminOrder) => {
    setSelectedOrder(order);
    setCourierInput(order.courier || "Flash Express");
    setTrackingInput(order.trackingNumber || "");
    setOrderStatusInput(order.orderStatus);
    setPaymentStatusInput(order.paymentStatus);
  };

  const handleSaveOrder = async (overridePaymentStatus?: string, overrideOrderStatus?: string) => {
    if (!selectedOrder) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/orders/${selectedOrder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentStatus: overridePaymentStatus ?? paymentStatusInput,
          orderStatus: overrideOrderStatus ?? orderStatusInput,
          courier: courierInput,
          trackingNumber: trackingInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "อัปเดตออเดอร์ไม่สำเร็จ");
        return;
      }
      toast.success("บันทึกสถานะออเดอร์เรียบร้อยแล้ว");
      setSelectedOrder(null);
      await onRefresh();
    } catch {
      toast.error("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOrder = async (id: string) => {
    if (!confirm("ยืนยันการลบคำสั่งซื้อนี้?")) return;
    try {
      const res = await fetch(`/api/orders/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("ลบคำสั่งซื้อแล้ว");
        await onRefresh();
      } else {
        toast.error("ลบคำสั่งซื้อไม่สำเร็จ");
      }
    } catch {
      toast.error("เกิดข้อผิดพลาด");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="ค้นหาเลขคำสั่งซื้อ, อีเมล, Tracking..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64 bg-[#131318] border border-zinc-800 rounded-lg pl-9 pr-3 py-2 text-xs text-zinc-100 focus:border-orange-500 outline-none"
            />
          </div>

          <select
            value={filterPayment}
            onChange={(e) => setFilterPayment(e.target.value)}
            className="bg-[#131318] border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-200 focus:border-orange-500 outline-none"
          >
            <option value="ALL">สถานะชำระ: ทั้งหมด</option>
            <option value="VERIFYING">รอตรวจสลิป</option>
            <option value="PAID">ชำระแล้ว</option>
            <option value="PENDING">รอโอน</option>
            <option value="REJECTED">สลิปไม่ผ่าน</option>
          </select>
        </div>
      </div>

      <div className="rounded-xl bg-[#131318] border border-zinc-800 overflow-x-auto">
        <table className="w-full min-w-[780px] text-left text-xs">
          <thead className="bg-[#0e0e12] border-b border-zinc-800 text-zinc-400">
            <tr>
              <th className="py-3.5 px-4">ออเดอร์</th>
              <th className="py-3.5 px-4">ลูกค้า</th>
              <th className="py-3.5 px-4">ยอดชำระ</th>
              <th className="py-3.5 px-4">สลิป / การชำระ</th>
              <th className="py-3.5 px-4">จัดส่ง / Tracking</th>
              <th className="py-3.5 px-4 text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-zinc-500">
                  ไม่พบรายการคำสั่งซื้อ
                </td>
              </tr>
            ) : (
              filtered.map((order) => (
                <tr key={order.id} className="hover:bg-zinc-900/40">
                  <td className="py-3.5 px-4">
                    <div className="font-mono font-bold text-white">{order.orderNumber}</div>
                    <div className="text-[11px] text-zinc-500">{formatDate(order.createdAt)}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-zinc-200">
                      {order.user?.name || "Member"}
                    </div>
                    <div className="text-[11px] text-zinc-500 font-mono">
                      {order.user?.email}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-orange-400">
                    {formatPrice(order.totalAmount)}
                  </td>
                  <td className="py-3.5 px-4 space-y-1">
                    {order.paymentStatus === "PAID" ? (
                      <Badge variant="success">ชำระแล้ว</Badge>
                    ) : order.paymentStatus === "VERIFYING" ? (
                      <Badge variant="orange">รอตรวจสลิป</Badge>
                    ) : order.paymentStatus === "REJECTED" ? (
                      <Badge variant="destructive">สลิปไม่ผ่าน</Badge>
                    ) : (
                      <Badge variant="outline">รอชำระ</Badge>
                    )}
                    {order.paymentSlipUrl && (
                      <div className="text-[10px] text-zinc-400">มีไฟล์สลิปแนบแล้ว</div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 space-y-1">
                    <Badge variant="outline">{order.orderStatus}</Badge>
                    {order.trackingNumber && (
                      <div className="text-[11px] font-mono text-orange-300">
                        {order.courier ? `${order.courier}: ` : ""}
                        {order.trackingNumber}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right space-x-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openOrderModal(order)}
                      className="gap-1.5 text-xs"
                    >
                      <Eye className="w-3.5 h-3.5 text-orange-400" />
                      <span>ตรวจสลิป / จัดส่ง</span>
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleDeleteOrder(order.id)}
                      className="text-zinc-500 hover:text-red-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Order Inspection Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-xl bg-[#131318] border border-zinc-800 max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white font-mono">
                  จัดการคำสั่งซื้อ {selectedOrder.orderNumber}
                </h3>
                <p className="text-xs text-zinc-400">
                  {selectedOrder.user?.name} ({selectedOrder.user?.email})
                </p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Slip Preview */}
              <div className="space-y-3">
                <div className="text-xs font-bold text-zinc-300">หลักฐานสลิปโอนเงิน</div>
                {selectedOrder.paymentSlipUrl ? (
                  <div className="rounded-lg border border-zinc-800 bg-[#0b0b0e] p-2 flex justify-center">
                    <img
                      src={selectedOrder.paymentSlipUrl}
                      alt="Payment slip"
                      className="max-h-72 object-contain rounded"
                    />
                  </div>
                ) : (
                  <div className="p-8 rounded-lg border border-dashed border-zinc-800 text-center text-xs text-zinc-500">
                    ลูกค้ายังไม่ได้อัปโหลดสลิป
                  </div>
                )}

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="default"
                    disabled={saving}
                    onClick={() => handleSaveOrder("PAID", "PROCESSING")}
                    className="flex-1 gap-1.5 text-xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>อนุมัติสลิป (PAID)</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={saving}
                    onClick={() => handleSaveOrder("REJECTED", selectedOrder.orderStatus)}
                    className="gap-1.5 text-xs"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>ปฏิเสธ</span>
                  </Button>
                </div>
              </div>

              {/* Shipping & Tracking */}
              <div className="space-y-4 text-xs">
                <div className="p-3 rounded-lg bg-[#0b0b0e] border border-zinc-800 space-y-1">
                  <div className="font-bold text-zinc-300">ที่อยู่จัดส่ง</div>
                  <p className="text-zinc-400 whitespace-pre-line">
                    {selectedOrder.shippingAddress}
                  </p>
                  <div className="pt-1 font-mono font-bold text-orange-400">
                    ยอดรวม: {formatPrice(selectedOrder.totalAmount)}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-zinc-400">สถานะการชำระเงิน</label>
                  <select
                    value={paymentStatusInput}
                    onChange={(e) => setPaymentStatusInput(e.target.value)}
                    className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100"
                  >
                    <option value="PENDING">PENDING (รอโอน)</option>
                    <option value="VERIFYING">VERIFYING (รอตรวจสลิป)</option>
                    <option value="PAID">PAID (ชำระแล้ว)</option>
                    <option value="REJECTED">REJECTED (สลิปไม่ผ่าน)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-zinc-400">สถานะคำสั่งซื้อ</label>
                  <select
                    value={orderStatusInput}
                    onChange={(e) => setOrderStatusInput(e.target.value)}
                    className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100"
                  >
                    <option value="PENDING">PENDING (รอดำเนินการ)</option>
                    <option value="PROCESSING">PROCESSING (กำลังเตรียมของ)</option>
                    <option value="SHIPPED">SHIPPED (จัดส่งแล้ว)</option>
                    <option value="DELIVERED">DELIVERED (ส่งถึงแล้ว)</option>
                    <option value="CANCELLED">CANCELLED (ยกเลิก)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-zinc-400">ขนส่ง (Courier)</label>
                  <input
                    type="text"
                    value={courierInput}
                    onChange={(e) => setCourierInput(e.target.value)}
                    placeholder="เช่น Flash Express, Kerry, ไปรษณีย์ EMS"
                    className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-zinc-400">เลขพัสดุ (Tracking Number)</label>
                  <input
                    type="text"
                    value={trackingInput}
                    onChange={(e) => setTrackingInput(e.target.value)}
                    placeholder="กรอกหมายเลขพัสดุ..."
                    className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 font-mono"
                  />
                </div>

                <Button
                  size="default"
                  variant="default"
                  disabled={saving}
                  onClick={() => handleSaveOrder()}
                  className="w-full gap-2"
                >
                  <Truck className="w-4 h-4" />
                  <span>{saving ? "กำลังบันทึก..." : "บันทึกข้อมูลการจัดส่ง"}</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
