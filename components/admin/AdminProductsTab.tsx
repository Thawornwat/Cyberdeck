"use client";

import React, { useState, useMemo } from "react";
import { Plus, Edit, Trash2, Search, X, Upload, Star } from "lucide-react";
import { RawAdminProduct } from "./types";
import { formatPrice } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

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

    setSaving(true);
    try {
      const endpoint = editingId
        ? `/api/admin/products/${editingId}`
        : "/api/admin/products";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="ค้นหาชื่อสินค้า, แบรนด์..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-64 bg-[#131318] border border-zinc-800 rounded-lg pl-9 pr-3 py-2 text-xs text-zinc-100 focus:border-orange-500 outline-none"
          />
        </div>

        <Button size="sm" variant="default" onClick={openAdd} className="gap-1.5">
          <Plus className="w-4 h-4" />
          <span>เพิ่มสินค้าใหม่</span>
        </Button>
      </div>

      <div className="rounded-xl bg-[#131318] border border-zinc-800 overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-xs">
          <thead className="bg-[#0e0e12] border-b border-zinc-800 text-zinc-400">
            <tr>
              <th className="py-3.5 px-4">สินค้า</th>
              <th className="py-3.5 px-4">หมวด / แบรนด์</th>
              <th className="py-3.5 px-4">ราคาขาย</th>
              <th className="py-3.5 px-4">สต็อก / ขายแล้ว</th>
              <th className="py-3.5 px-4">สถานะ</th>
              <th className="py-3.5 px-4 text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-zinc-900/40">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-lg bg-[#0b0b0e] border border-zinc-800 p-1 flex-shrink-0 flex items-center justify-center">
                      <img
                        src={p.images?.[0]?.url || "/logo.png"}
                        alt={p.name}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-zinc-100 truncate max-w-[240px]">
                        {p.name}
                      </div>
                      <div className="text-[11px] text-zinc-500 font-mono">
                        {p.images?.length || 0} รูป · {p.slug}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4">
                  <div className="font-mono text-orange-400">{p.brand}</div>
                  <div className="text-[11px] text-zinc-500">{p.category?.name || "Handheld"}</div>
                </td>
                <td className="py-3 px-4 font-mono">
                  <div className="font-bold text-white">
                    {formatPrice(p.salePrice && p.salePrice > 0 ? p.salePrice : p.price)}
                  </div>
                  {p.salePrice && p.salePrice > 0 && p.salePrice < p.price && (
                    <div className="text-[11px] text-zinc-500 line-through">
                      {formatPrice(p.price)}
                    </div>
                  )}
                </td>
                <td className="py-3 px-4 font-mono">
                  <span className={p.stock <= 2 ? "text-red-400 font-bold" : "text-zinc-200"}>
                    {p.stock}
                  </span>
                  <span className="text-zinc-500"> / {p.sold}</span>
                </td>
                <td className="py-3 px-4 space-x-1">
                  {p.featured && <Badge variant="orange">แนะนำ</Badge>}
                  <Badge variant={p.isActive ? "success" : "destructive"}>
                    {p.isActive ? "เปิดขาย" : "ซ่อน"}
                  </Badge>
                </td>
                <td className="py-3 px-4 text-right space-x-1">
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
            className="w-full max-w-3xl rounded-xl bg-[#131318] border border-zinc-800 max-h-[90vh] overflow-y-auto p-6 space-y-5 text-xs"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-base font-bold text-white">
                {editingId ? "แก้ไขข้อมูลสินค้า" : "เพิ่มสินค้าใหม่"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="text-zinc-400">ชื่อสินค้า *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100"
                />
              </div>
              <div className="space-y-1">
                <label className="text-zinc-400">แบรนด์ *</label>
                <input
                  required
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100"
                />
              </div>
              <div className="space-y-1">
                <label className="text-zinc-400">รุ่น (Model)</label>
                <input
                  value={form.model}
                  onChange={(e) => setForm({ ...form, model: e.target.value })}
                  className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100"
                />
              </div>
              <div className="space-y-1">
                <label className="text-zinc-400">หมวดหมู่</label>
                <select
                  value={form.categorySlug}
                  onChange={(e) => setForm({ ...form, categorySlug: e.target.value })}
                  className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100"
                >
                  <option value="handheld">เครื่องเกม Handheld</option>
                  <option value="accessories">อุปกรณ์เสริม</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-zinc-400">ราคาปกติ (บาท) *</label>
                <input
                  type="number"
                  required
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-zinc-400">ราคาลดพิเศษ (เว้นว่างถ้าไม่ลด)</label>
                <input
                  type="number"
                  value={form.salePrice}
                  onChange={(e) => setForm({ ...form, salePrice: e.target.value })}
                  className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-zinc-400">จำนวนสต็อก *</label>
                <input
                  type="number"
                  required
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 font-mono"
                />
              </div>
              <div className="flex items-center gap-4 pt-5">
                <label className="flex items-center gap-2 text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                    className="accent-orange-500"
                  />
                  <span>แสดงใน Hero / แนะนำ</span>
                </label>
                <label className="flex items-center gap-2 text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="accent-orange-500"
                  />
                  <span>เปิดขายหน้าร้าน</span>
                </label>
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="text-zinc-400">รายละเอียดสินค้า</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100"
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

            <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
              <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
                ยกเลิก
              </Button>
              <Button type="submit" variant="default" disabled={saving || uploading}>
                {saving ? "กำลังบันทึก..." : "บันทึกข้อมูลสินค้า"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
