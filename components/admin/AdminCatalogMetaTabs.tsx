"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Plus, Trash2, Star, ShieldCheck, User as UserIcon } from "lucide-react";
import {
  BrandItem,
  CouponItem,
  UserItem,
  AdminReviewItem,
} from "./types";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

/* ---------------- BRANDS TAB ---------------- */
export function AdminBrandsTab({
  brands,
  onRefresh,
}: {
  brands: BrandItem[];
  onRefresh: () => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [badge, setBadge] = useState("");
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/brands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, tagline, badge }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "เพิ่มแบรนด์ไม่สำเร็จ");
        return;
      }
      toast.success("เพิ่มแบรนด์สำเร็จ");
      setName("");
      setTagline("");
      setBadge("");
      await onRefresh();
    } catch {
      toast.error("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("ยืนยันลบแบรนด์นี้?")) return;
    try {
      const res = await fetch(`/api/admin/brands/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("ลบแบรนด์แล้ว");
        await onRefresh();
      } else {
        toast.error("ลบแบรนด์ไม่สำเร็จ");
      }
    } catch {
      toast.error("เกิดข้อผิดพลาดในการเชื่อมต่อ");
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAdd}
        className="p-6 rounded-2xl bg-[#131318] border border-zinc-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end text-sm"
      >
        <div className="space-y-1.5">
          <label className="text-zinc-400">ชื่อแบรนด์ *</label>
          <input
            required
            placeholder="เช่น ASUS, Valve"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-zinc-100"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-zinc-400">คำโปรยสั้น ๆ</label>
          <input
            placeholder="เช่น ROG Ally Series"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-zinc-100"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-zinc-400">ป้ายกำกับ (Badge)</label>
          <input
            placeholder="เช่น Official"
            value={badge}
            onChange={(e) => setBadge(e.target.value)}
            className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-zinc-100"
          />
        </div>
        <Button type="submit" size="lg" disabled={saving} className="gap-2 text-sm font-bold w-full">
          <Plus className="w-4 h-4" />
          <span>เพิ่มแบรนด์</span>
        </Button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {brands.map((b) => (
          <div
            key={b.id}
            className="p-6 rounded-2xl bg-[#131318] border border-zinc-800 flex items-center justify-between gap-4"
          >
            <div>
              <div className="font-bold text-base sm:text-lg text-white">{b.name}</div>
              {b.tagline && <div className="text-sm text-zinc-400 mt-1">{b.tagline}</div>}
              {b.badge && (
                <Badge variant="orange" className="mt-2.5 text-xs px-2.5 py-0.5">
                  {b.badge}
                </Badge>
              )}
            </div>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => handleDelete(b.id)}
              className="text-zinc-500 hover:text-red-400 flex-shrink-0"
            >
              <Trash2 className="w-5 h-5" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- COUPONS TAB ---------------- */
export function AdminCouponsTab({
  coupons,
  onRefresh,
}: {
  coupons: CouponItem[];
  onRefresh: () => Promise<void>;
}) {
  const [code, setCode] = useState("");
  const [type, setType] = useState("FIXED");
  const [value, setValue] = useState("");
  const [minPurchase, setMinPurchase] = useState("0");
  const [maxUses, setMaxUses] = useState("");
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !value) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, type, value, minPurchase, maxUses }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "สร้างคูปองไม่สำเร็จ");
        return;
      }
      toast.success("สร้างคูปองส่วนลดแล้ว");
      setCode("");
      setValue("");
      setMinPurchase("0");
      setMaxUses("");
      await onRefresh();
    } catch {
      toast.error("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (c: CouponItem) => {
    try {
      const res = await fetch(`/api/admin/coupons/${c.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !c.isActive }),
      });
      if (!res.ok) {
        toast.error("อัปเดตสถานะคูปองไม่สำเร็จ");
        return;
      }
      await onRefresh();
    } catch {
      toast.error("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("ยืนยันลบคูปองนี้?")) return;
    try {
      const res = await fetch(`/api/admin/coupons/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("ลบคูปองแล้ว");
        await onRefresh();
      } else {
        toast.error("ลบคูปองไม่สำเร็จ");
      }
    } catch {
      toast.error("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAdd}
        className="p-6 rounded-2xl bg-[#131318] border border-zinc-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end text-sm"
      >
        <div className="space-y-1.5">
          <label className="text-zinc-400">โค้ดส่วนลด *</label>
          <input
            required
            placeholder="CYBER500"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-zinc-100 font-mono"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-zinc-400">ประเภท</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-zinc-100"
          >
            <option value="FIXED">ลดเป็นบาท (฿)</option>
            <option value="PERCENT">ลดเป็น %</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label className="text-zinc-400">มูลค่าลด *</label>
          <input
            type="number"
            required
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-zinc-100 font-mono"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-zinc-400">ขั้นต่ำ (฿)</label>
          <input
            type="number"
            value={minPurchase}
            onChange={(e) => setMinPurchase(e.target.value)}
            className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-zinc-100 font-mono"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-zinc-400">จำกัดจำนวนครั้ง</label>
          <input
            type="number"
            placeholder="ไม่จำกัด"
            value={maxUses}
            onChange={(e) => setMaxUses(e.target.value)}
            className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-zinc-100 font-mono"
          />
        </div>
        <Button type="submit" size="lg" disabled={saving} className="gap-2 text-sm font-bold w-full">
          <Plus className="w-4 h-4" />
          <span>สร้างโค้ด</span>
        </Button>
      </form>

      <div className="rounded-2xl bg-[#131318] border border-zinc-800 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#0e0e12] border-b border-zinc-800 text-zinc-400 text-xs uppercase tracking-wider">
            <tr>
              <th className="py-4 px-5">โค้ด</th>
              <th className="py-4 px-5">ส่วนลด</th>
              <th className="py-4 px-5">ขั้นต่ำ</th>
              <th className="py-4 px-5">ใช้ไปแล้ว</th>
              <th className="py-4 px-5">สถานะ</th>
              <th className="py-4 px-5 text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {coupons.map((c) => (
              <tr key={c.id}>
                <td className="py-4 px-5 font-mono font-bold text-orange-400 text-base">{c.code}</td>
                <td className="py-4 px-5 font-mono">
                  {c.type === "PERCENT" ? `${c.value}%` : `฿${c.value.toLocaleString()}`}
                </td>
                <td className="py-4 px-5 font-mono">฿{c.minPurchase.toLocaleString()}</td>
                <td className="py-4 px-5 font-mono">
                  {c.usedCount} / {c.maxUses ?? "∞"}
                </td>
                <td className="py-4 px-5">
                  <button
                    onClick={() => toggleActive(c)}
                    className="cursor-pointer"
                  >
                    <Badge variant={c.isActive ? "success" : "destructive"} className="text-xs">
                      {c.isActive ? "เปิดใช้งาน" : "ปิดอยู่"}
                    </Badge>
                  </button>
                </td>
                <td className="py-4 px-5 text-right">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleDelete(c.id)}
                    className="text-zinc-500 hover:text-red-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------- USERS TAB ---------------- */
export function AdminUsersTab({
  users,
  onRefresh,
}: {
  users: UserItem[];
  onRefresh: () => Promise<void>;
}) {
  const toggleRole = async (u: UserItem) => {
    const nextRole = u.role === "ADMIN" ? "USER" : "ADMIN";
    if (!confirm(`เปลี่ยนสิทธิ์ของ ${u.email} เป็น ${nextRole}?`)) return;
    try {
      const res = await fetch(`/api/admin/users/${u.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success("อัปเดตสิทธิ์ผู้ใช้แล้ว");
        await onRefresh();
      } else {
        toast.error(data.error || "ไม่สามารถอัปเดตสิทธิ์ได้");
      }
    } catch {
      toast.error("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    }
  };

  return (
    <div className="rounded-2xl bg-[#131318] border border-zinc-800 overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-[#0e0e12] border-b border-zinc-800 text-zinc-400 text-xs uppercase tracking-wider">
          <tr>
            <th className="py-4 px-5">ผู้ใช้งาน</th>
            <th className="py-4 px-5">สิทธิ์</th>
            <th className="py-4 px-5">ออเดอร์ / รีวิว</th>
            <th className="py-4 px-5">สมัครเมื่อ</th>
            <th className="py-4 px-5 text-right">จัดการสิทธิ์</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-800">
          {users.map((u) => (
            <tr key={u.id} className="hover:bg-zinc-900/40">
              <td className="py-4 px-5">
                <div className="font-bold text-white text-base">{u.name || "Member"}</div>
                <div className="text-xs font-mono text-zinc-400 mt-0.5">{u.email}</div>
              </td>
              <td className="py-4 px-5">
                <Badge variant={u.role === "ADMIN" ? "orange" : "outline"} className="text-xs">
                  {u.role}
                </Badge>
              </td>
              <td className="py-4 px-5 font-mono">
                {u._count?.orders ?? 0} / {u._count?.reviews ?? 0}
              </td>
              <td className="py-4 px-5 text-zinc-400">{formatDate(u.createdAt)}</td>
              <td className="py-4 px-5 text-right">
                <Button
                  size="default"
                  variant="outline"
                  onClick={() => toggleRole(u)}
                  className="gap-2 text-sm"
                >
                  {u.role === "ADMIN" ? (
                    <>
                      <UserIcon className="w-4 h-4" />
                      <span>ลดเป็น USER</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4 text-orange-400" />
                      <span>ตั้งเป็น ADMIN</span>
                    </>
                  )}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------- REVIEWS TAB ---------------- */
export function AdminReviewsTab({
  reviews,
  onRefresh,
}: {
  reviews: AdminReviewItem[];
  onRefresh: () => Promise<void>;
}) {
  const handleDelete = async (id: string) => {
    if (!confirm("ยืนยันลบรีวิวนี้?")) return;
    try {
      const res = await fetch(`/api/admin/reviews/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("ลบรีวิวแล้ว");
        await onRefresh();
      } else {
        toast.error("ลบรีวิวไม่สำเร็จ");
      }
    } catch {
      toast.error("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    }
  };

  if (reviews.length === 0) {
    return (
      <div className="p-12 rounded-2xl bg-[#131318] border border-zinc-800 text-center text-sm text-zinc-500">
        ยังไม่มีรีวิวจากผู้ใช้งานในระบบ
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {reviews.map((r) => (
        <div
          key={r.id}
          className="p-6 rounded-2xl bg-[#131318] border border-zinc-800 flex items-start justify-between gap-4 text-sm"
        >
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-bold text-white text-base">{r.user.name || r.user.email}</span>
              <span className="text-zinc-500">รีวิว</span>
              <Link
                href={`/products/${r.product.slug}`}
                className="text-orange-400 hover:underline font-semibold"
              >
                {r.product.name}
              </Link>
              <span className="flex items-center gap-1 text-orange-400 font-mono">
                <Star className="w-4 h-4 fill-orange-400" /> {r.rating}/5
              </span>
            </div>
            {r.title && <div className="font-semibold text-zinc-200 text-base">{r.title}</div>}
            <p className="text-zinc-400 leading-relaxed">{r.body}</p>
            <div className="text-xs text-zinc-500 font-mono">
              {formatDate(r.createdAt)}
            </div>
          </div>

          <Button
            size="icon"
            variant="ghost"
            onClick={() => handleDelete(r.id)}
            className="text-zinc-500 hover:text-red-400 flex-shrink-0"
          >
            <Trash2 className="w-5 h-5" />
          </Button>
        </div>
      ))}
    </div>
  );
}
