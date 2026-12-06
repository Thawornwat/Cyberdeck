"use client";

import React, { useState, useMemo } from "react";
import { Plus, Edit, Trash2, Search, X, Upload, Star, Clock } from "lucide-react";
import { RawAdminProduct } from "./types";
import { formatPrice, formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

function toLocalDateTimeInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

interface AdminProductsTabProps {
  products: RawAdminProduct[];
  onRefresh: () => Promise<void>;
}

const EMPTY_FORM = {
  name: "",
  slug: "",
  brand: "",
  model: "",
  categorySlug: "handheld",
  description: "",
  price: "",
  salePrice: "",
  saleEndsAt: "",
  stock: "10",
  featured: false,
  isActive: true,
  cpu: "",
  gpu: "",
  ram: "",
  storage: "",
  display: "",
  battery: "",
  weight: "",
  os: "Windows 11 Home",
  connectivity: "",
  perfGaming: "80",
  perfBattery: "75",
  perfPortable: "75",
  perfCooling: "75",
  perfValue: "80",
  images: [] as string[],
};

export function AdminProductsTab({ products, onRefresh }: AdminProductsTabProps) {
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    if (!search.trim()) return products;
    const q = search.toLowerCase();
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
    );
  }, [products, search]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setNewImageUrl("");
    setModalOpen(true);
  };

  const openEdit = (p: RawAdminProduct) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      slug: p.slug,
      brand: p.brand,
      model: p.model || "",
      categorySlug: p.category?.slug || "handheld",
      description: p.description || "",
      price: String(p.price),
      salePrice: p.salePrice ? String(p.salePrice) : "",
      saleEndsAt: toLocalDateTimeInput(p.saleEndsAt),
      stock: String(p.stock),
      featured: Boolean(p.featured),
      isActive: Boolean(p.isActive),
      cpu: p.cpu || "",
      gpu: p.gpu || "",
      ram: p.ram || "",
      storage: p.storage || "",
      display: p.display || "",
      battery: p.battery || "",
      weight: p.weight || "",
      os: p.os || "Windows 11 Home",
      connectivity: p.connectivity || "",
      perfGaming: String(p.perfGaming ?? 75),
      perfBattery: String(p.perfBattery ?? 75),
      perfPortable: String(p.perfPortable ?? 75),
      perfCooling: String(p.perfCooling ?? 75),
      perfValue: String(p.perfValue ?? 75),
      images: p.images?.map((img) => img.url) || [],
    });
    setNewImageUrl("");
    setModalOpen(true);
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const fd = new FormData();
        fd.append("file", files[i]);
        fd.append("folder", "products");
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (res.ok && data.url) uploadedUrls.push(data.url);
      }
      if (uploadedUrls.length > 0) {
        setForm((prev) => ({
          ...prev,
          images: [...prev.images, ...uploadedUrls],
        }));
        toast.success(`อัปโหลดรูปภาพสำเร็จ ${uploadedUrls.length} รูป`);
      }
    } catch {
      toast.error("อัปโหลดรูปภาพไม่สำเร็จ");
    } finally {
      setUploading(false);
    }
  };

  const handleAddUrl = () => {
    const url = newImageUrl.trim();
    if (!url) return;
    setForm((prev) => ({ ...prev, images: [...prev.images, url] }));
    setNewImageUrl("");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.brand.trim() || !form.price) {
      toast.error("กรุณากรอกชื่อ แบรนด์ และราคา");
      return;
    }

    const basePrice = Number(form.price);
    const promoPrice = form.salePrice.trim() ? Number(form.salePrice) : null;
    if (promoPrice !== null && (Number.isNaN(promoPrice) || promoPrice <= 0 || promoPrice >= basePrice)) {
      toast.error("ราคาลดพิเศษต้องมากกว่า 0 และน้อยกว่าราคาปกติ");
      return;
    }

    let saleEndsAtIso: string | null = null;
    if (promoPrice !== null && form.saleEndsAt.trim()) {
      const parsedEnd = new Date(form.saleEndsAt);
      if (Number.isNaN(parsedEnd.getTime())) {
        toast.error("รูปแบบวันเวลาสิ้นสุดโปรโมชั่นไม่ถูกต้อง");
        return;
      }
      saleEndsAtIso = parsedEnd.toISOString();
    }

    setSaving(true);
    try {
      const endpoint = editingId
        ? `/api/admin/products/${editingId}`
        : "/api/admin/products";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          saleEndsAt: saleEndsAtIso,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "บันทึกสินค้าไม่สำเร็จ");
        return;
      }

      toast.success(editingId ? "อัปเดตสินค้าสำเร็จ" : "เพิ่มสินค้าใหม่สำเร็จ");
      setModalOpen(false);
      await onRefresh();
    } catch {
      toast.error("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`ต้องการลบสินค้า "${name}" หรือไม่?`)) return;
    try {
      const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("ลบสินค้าแล้ว");
        await onRefresh();
      } else {
        toast.error("ลบสินค้าไม่สำเร็จ");
      }
    } catch {
      toast.error("เกิดข้อผิดพลาด");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative w-full sm:w-auto">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="ค้นหาชื่อสินค้า, แบรนด์..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-80 bg-[#131318] border border-zinc-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-zinc-100 focus:border-orange-500 outline-none"
          />
        </div>

        <Button size="lg" variant="default" onClick={openAdd} className="gap-2 text-sm px-5">
          <Plus className="w-4 h-4" />
          <span>เพิ่มสินค้าใหม่</span>
        </Button>
      </div>

      <div className="rounded-2xl bg-[#131318] border border-zinc-800 overflow-x-auto">
        <table className="w-full min-w-[840px] text-left text-sm">
          <thead className="bg-[#0e0e12] border-b border-zinc-800 text-zinc-400 text-xs uppercase tracking-wider">
            <tr>
              <th className="py-4 px-5">สินค้า</th>
              <th className="py-4 px-5">หมวด / แบรนด์</th>
              <th className="py-4 px-5">ราคาขาย</th>
              <th className="py-4 px-5">สต็อก / ขายแล้ว</th>
              <th className="py-4 px-5">สถานะ</th>
              <th className="py-4 px-5 text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-zinc-900/40">
                <td className="py-4 px-5">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-xl bg-[#0b0b0e] border border-zinc-800 p-1.5 flex-shrink-0 flex items-center justify-center">
                      <img
                        src={p.images?.[0]?.url || "/logo.png"}
                        alt={p.name}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-zinc-100 truncate max-w-[300px] text-base">
                        {p.name}
                      </div>
                      <div className="text-xs text-zinc-500 font-mono mt-0.5">
                        {p.images?.length || 0} รูป · {p.slug}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-4 px-5">
                  <div className="font-mono text-orange-400 font-semibold">{p.brand}</div>
                  <div className="text-xs text-zinc-500 mt-0.5">{p.category?.name || "Handheld"}</div>
                </td>
                <td className="py-4 px-5 font-mono">
                  <div className="font-bold text-white text-base">
                    {formatPrice(p.salePrice && p.salePrice > 0 ? p.salePrice : p.price)}
                  </div>
                  {p.salePrice && p.salePrice > 0 && p.salePrice < p.price && (
                    <div className="text-xs text-zinc-500 line-through">
                      {formatPrice(p.price)}
                    </div>
                  )}
                  {p.salePrice && p.salePrice > 0 && p.saleEndsAt && (
                    <div
                      className={`text-[11px] mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded ${
                        new Date(p.saleEndsAt).getTime() > Date.now()
                          ? "bg-orange-500/15 text-orange-300"
                          : "bg-red-500/15 text-red-400"
                      }`}
                    >
                      <Clock className="w-3 h-3" />
                      <span>
                        {new Date(p.saleEndsAt).getTime() > Date.now()
                          ? `ถึง ${formatDate(p.saleEndsAt)} ${new Date(p.saleEndsAt).toLocaleTimeString("th-TH", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}`
                          : "หมดเวลาลดแล้ว"}
                      </span>
                    </div>
                  )}
                </td>
                <td className="py-4 px-5 font-mono text-base">
                  <span className={p.stock <= 2 ? "text-red-400 font-bold" : "text-zinc-200"}>
                    {p.stock}
                  </span>
                  <span className="text-zinc-500"> / {p.sold}</span>
                </td>
                <td className="py-4 px-5 space-x-1.5">
                  {p.featured && <Badge variant="orange" className="text-xs">แนะนำ</Badge>}
                  <Badge variant={p.isActive ? "success" : "destructive"} className="text-xs">
                    {p.isActive ? "เปิดขาย" : "ซ่อน"}
                  </Badge>
                </td>
                <td className="py-4 px-5 text-right space-x-1.5">
                  <Button size="icon" variant="ghost" onClick={() => openEdit(p)}>
                    <Edit className="w-4 h-4 text-zinc-300" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleDelete(p.id, p.name)}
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

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-5xl rounded-2xl bg-[#131318] border border-zinc-800 max-h-[92vh] overflow-y-auto p-6 sm:p-8 space-y-6 text-sm"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <h3 className="text-xl font-bold text-white">
                {editingId ? "แก้ไขข้อมูลสินค้า" : "เพิ่มสินค้าใหม่"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-zinc-400">ชื่อสินค้า *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-zinc-100"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-zinc-400">แบรนด์ *</label>
                <input
                  required
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-zinc-100"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-zinc-400">รุ่น (Model)</label>
                <input
                  value={form.model}
                  onChange={(e) => setForm({ ...form, model: e.target.value })}
                  className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-zinc-100"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-zinc-400">หมวดหมู่</label>
                <select
                  value={form.categorySlug}
                  onChange={(e) => setForm({ ...form, categorySlug: e.target.value })}
                  className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-zinc-100"
                >
                  <option value="handheld">เครื่องเกม Handheld</option>
                  <option value="accessories">อุปกรณ์เสริม</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-zinc-400">ราคาปกติ (บาท) *</label>
                <input
                  type="number"
                  required
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-zinc-100 font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-zinc-400">ราคาลดพิเศษ (เว้นว่างถ้าไม่ลด)</label>
                  {Number(form.price) > 0 &&
                    Number(form.salePrice) > 0 &&
                    Number(form.salePrice) < Number(form.price) && (
                      <span className="text-xs font-mono font-bold text-emerald-400">
                        ลด{" "}
                        {Math.round(
                          ((Number(form.price) - Number(form.salePrice)) /
                            Number(form.price)) *
                            100
                        )}
                        % (ประหยัด{" "}
                        {formatPrice(Number(form.price) - Number(form.salePrice))})
                      </span>
                    )}
                </div>
                <input
                  type="number"
                  value={form.salePrice}
                  onChange={(e) => setForm({ ...form, salePrice: e.target.value })}
                  className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-zinc-100 font-mono"
                />
              </div>

              <div className="sm:col-span-2 p-4 rounded-xl bg-[#0b0b0e] border border-zinc-800 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-zinc-300 font-semibold flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-orange-400" />
                    <span>ตั้งเวลาสิ้นสุดลดราคา (แสดงในหน้า Daily Deals)</span>
                  </label>
                  {form.saleEndsAt && (
                    <span className="text-xs font-mono text-orange-400">
                      สิ้นสุด:{" "}
                      {new Date(form.saleEndsAt).toLocaleString("th-TH", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="datetime-local"
                    disabled={!form.salePrice.trim()}
                    value={form.saleEndsAt}
                    onChange={(e) => setForm({ ...form, saleEndsAt: e.target.value })}
                    className="flex-1 min-w-[220px] bg-[#131318] border border-zinc-700 rounded-xl px-3.5 py-2 text-zinc-100 font-mono disabled:opacity-40"
                  />
                  {[
                    {
                      label: "+1 ชม.",
                      getDate: () => new Date(Date.now() + 3600_000),
                    },
                    {
                      label: "+6 ชม.",
                      getDate: () => new Date(Date.now() + 6 * 3600_000),
                    },
                    {
                      label: "สิ้นสุดวันนี้ (23:59)",
                      getDate: () => {
                        const d = new Date();
                        d.setHours(23, 59, 0, 0);
                        return d;
                      },
                    },
                    {
                      label: "+3 วัน",
                      getDate: () => new Date(Date.now() + 3 * 86400_000),
                    },
                    {
                      label: "+7 วัน",
                      getDate: () => new Date(Date.now() + 7 * 86400_000),
                    },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      disabled={!form.salePrice.trim()}
                      onClick={() =>
                        setForm({
                          ...form,
                          saleEndsAt: toLocalDateTimeInput(preset.getDate().toISOString()),
                        })
                      }
                      className="px-2.5 py-2 rounded-lg bg-[#131318] border border-zinc-800 hover:border-orange-500/60 text-xs text-zinc-300 hover:text-orange-300 disabled:opacity-40 cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                  {form.saleEndsAt && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, saleEndsAt: "" })}
                      className="px-2.5 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400 hover:bg-red-500/20 cursor-pointer"
                    >
                      ล้างเวลา
                    </button>
                  )}
                </div>
                {!form.salePrice.trim() && (
                  <p className="text-xs text-zinc-500">
                    * กรอกราคาลดพิเศษด้านบนก่อน จึงจะตั้งเวลาสิ้นสุดโปรโมชั่นได้ (หากเว้นว่างไว้จะลดราคาต่อเนื่องไม่จำกัดเวลา)
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="text-zinc-400">จำนวนสต็อก *</label>
                <input
                  type="number"
                  required
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-zinc-100 font-mono"
                />
              </div>
              <div className="flex items-center gap-5 pt-6">
                <label className="flex items-center gap-2.5 text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                    className="accent-orange-500 w-4 h-4"
                  />
                  <span>แสดงใน Hero / แนะนำ</span>
                </label>
                <label className="flex items-center gap-2.5 text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="accent-orange-500 w-4 h-4"
                  />
                  <span>เปิดขายหน้าร้าน</span>
                </label>
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-zinc-400">รายละเอียดสินค้า</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-zinc-100"
                />
              </div>
            </div>

            {/* Multi-Image Gallery Manager */}
            <div className="p-4 rounded-xl bg-[#0b0b0e] border border-zinc-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-200">แกลเลอรีรูปภาพสินค้า (หลายรูป)</span>
                <label className="px-3 py-1.5 rounded-lg bg-orange-500/15 border border-orange-500/30 text-orange-300 font-semibold cursor-pointer inline-flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? "กำลังอัปโหลด..." : "อัปโหลดรูป"}</span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleUploadFiles}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="หรือวาง URL รูปภาพแล้วกดเพิ่ม..."
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  className="flex-1 bg-[#131318] border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100"
                />
                <Button type="button" size="sm" variant="secondary" onClick={handleAddUrl}>
                  เพิ่ม URL
                </Button>
              </div>

              {form.images.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 pt-1">
                  {form.images.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="relative rounded-lg bg-[#131318] border border-zinc-800 p-1.5 group"
                    >
                      <img
                        src={url}
                        alt={`img-${idx}`}
                        className="w-full h-16 object-contain rounded"
                      />
                      {idx === 0 && (
                        <span className="absolute top-1 left-1 px-1 py-0.5 rounded bg-orange-500 text-zinc-950 text-[9px] font-bold">
                          หลัก
                        </span>
                      )}
                      <div className="flex items-center justify-between mt-1">
                        {idx > 0 ? (
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...form.images];
                              const [picked] = next.splice(idx, 1);
                              next.unshift(picked);
                              setForm({ ...form, images: next });
                            }}
                            className="text-[10px] text-orange-400 hover:underline cursor-pointer flex items-center gap-0.5"
                          >
                            <Star className="w-2.5 h-2.5" /> ตั้งหลัก
                          </button>
                        ) : (
                          <span className="text-[10px] text-zinc-500">ภาพหลัก</span>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              images: form.images.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-[10px] text-red-400 hover:underline cursor-pointer"
                        >
                          ลบ
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Hardware Specs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                ["CPU", "cpu"],
                ["GPU", "gpu"],
                ["RAM", "ram"],
                ["Storage", "storage"],
                ["Display", "display"],
                ["Battery", "battery"],
                ["Weight", "weight"],
                ["OS", "os"],
                ["Ports / Connectivity", "connectivity"],
              ].map(([label, key]) => (
                <div key={key} className="space-y-1">
                  <label className="text-zinc-400">{label}</label>
                  <input
                    value={(form as any)[key]}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 font-mono"
                  />
                </div>
              ))}
            </div>

            {/* Performance Scores */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-3.5 rounded-xl bg-[#0b0b0e] border border-zinc-800">
              {[
                ["Gaming", "perfGaming"],
                ["Battery", "perfBattery"],
                ["Portable", "perfPortable"],
                ["Cooling", "perfCooling"],
                ["Value", "perfValue"],
              ].map(([label, key]) => (
                <div key={key} className="space-y-1">
                  <label className="text-zinc-400">{label} (0-100)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={(form as any)[key]}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    className="w-full bg-[#131318] border border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-100 font-mono"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-zinc-800">
              <Button type="button" size="lg" variant="ghost" onClick={() => setModalOpen(false)}>
                ยกเลิก
              </Button>
              <Button type="submit" size="lg" variant="default" disabled={saving || uploading}>
                {saving ? "กำลังบันทึก..." : "บันทึกข้อมูลสินค้า"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
