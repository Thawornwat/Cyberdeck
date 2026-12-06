"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useCartStore } from "@/lib/cart-store";
import { useWishlistStore } from "@/lib/wishlist-store";
import {
  User,
  Mail,
  ShieldCheck,
  Package,
  LogOut,
  ChevronRight,
  Save,
  MapPin,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AdminViewOnlyNotice } from "@/components/admin/AdminViewOnlyNotice";
import {
  THAI_PROVINCES,
  THAI_PROVINCE_POSTAL_PREFIX,
  validateProvinceAndPostal,
  validateRecipientName,
  validateThaiAddress,
  validateThaiPhone,
} from "@/lib/shipping-validator";
import { formatPrice } from "@/lib/utils";
import { toast } from "sonner";

interface ProfileData {
  id: string;
  name: string | null;
  email: string;
  role: string;
  image: string | null;
  phone: string | null;
  defaultAddress: string | null;
  defaultProvince: string | null;
  defaultPostalCode: string | null;
  orderCount: number;
  totalSpent: number;
}

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "ADMIN";
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [defaultAddress, setDefaultAddress] = useState("");
  const [defaultProvince, setDefaultProvince] = useState("กรุงเทพมหานคร");
  const [defaultPostalCode, setDefaultPostalCode] = useState("");

  useEffect(() => {
    if (status === "unauthenticated" || isAdmin) {
      setLoading(false);
      return;
    }
    if (status !== "authenticated") return;

    fetch("/api/profile", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
          setProfile(data.user);
          setName(data.user.name || "");
          setPhone(data.user.phone || "");
          setDefaultAddress(data.user.defaultAddress || "");
          setDefaultProvince(data.user.defaultProvince || "กรุงเทพมหานคร");
          setDefaultPostalCode(data.user.defaultPostalCode || "");
        }
      })
      .finally(() => setLoading(false));
  }, [status]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      const nameErr = validateRecipientName(name);
      if (nameErr) {
        toast.error(nameErr);
        return;
      }
    }
    if (phone.trim()) {
      const phoneErr = validateThaiPhone(phone);
      if (phoneErr) {
        toast.error(phoneErr);
        return;
      }
    }
    if (defaultAddress.trim()) {
      const addrErr = validateThaiAddress(defaultAddress);
      if (addrErr) {
        toast.error(addrErr);
        return;
      }
    }
    if (defaultPostalCode.trim() || defaultProvince.trim()) {
      const { provinceError, postalError } = validateProvinceAndPostal(
        defaultProvince,
        defaultPostalCode
      );
      if (provinceError) {
        toast.error(provinceError);
        return;
      }
      if (defaultPostalCode.trim() && postalError) {
        toast.error(postalError);
        return;
      }
    }

    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          defaultAddress,
          defaultProvince,
          defaultPostalCode,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("บันทึกข้อมูลโปรไฟล์และที่อยู่จัดส่งแล้ว");
        setProfile((prev) => (prev ? { ...prev, ...data.user } : prev));
      } else {
        toast.error(data.error || "บันทึกไม่สำเร็จ");
      }
    } catch {
      toast.error("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    } finally {
      setSaving(false);
    }
  };

  if (status === "loading" || (!isAdmin && loading)) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
        <p className="text-xs text-zinc-400 font-mono">กำลังโหลดโปรไฟล์...</p>
      </div>
    );
  }

  if (isAdmin) {
    return <AdminViewOnlyNotice featureLabel="หน้าโปรไฟล์สมาชิก" />;
  }

  if (status === "unauthenticated" || !session?.user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-14 h-14 rounded-xl bg-[#131318] border border-zinc-800 flex items-center justify-center text-zinc-400 mx-auto">
          <User className="w-7 h-7" />
        </div>
        <h2 className="text-2xl font-bold text-white">กรุณาเข้าสู่ระบบ</h2>
        <p className="text-xs text-zinc-400">
          เข้าสู่ระบบเพื่อจัดการที่อยู่จัดส่งและดูประวัติคำสั่งซื้อ
        </p>
        <Link href="/login?callbackUrl=/profile">
          <Button variant="default" size="default">
            เข้าสู่ระบบ
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Banner */}
      <div className="p-6 sm:p-8 rounded-xl bg-[#131318] border border-zinc-800 flex flex-col sm:flex-row items-center sm:items-start gap-6">
        {profile?.image || session.user.image ? (
          <img
            src={profile?.image || session.user.image || ""}
            alt={profile?.name || "Avatar"}
            className="w-20 h-20 rounded-xl object-cover border border-zinc-700 flex-shrink-0"
          />
        ) : (
          <div className="w-20 h-20 rounded-xl bg-orange-500 flex items-center justify-center text-2xl font-bold text-zinc-950 flex-shrink-0">
            {(profile?.name || session.user.name || "U")[0].toUpperCase()}
          </div>
        )}

        <div className="flex-1 text-center sm:text-left space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <h1 className="text-2xl font-bold text-white">
              {profile?.name || session.user.name}
            </h1>
            {isAdmin ? (
              <Badge variant="orange" className="w-fit mx-auto sm:mx-0">
                ADMIN
              </Badge>
            ) : (
              <Badge variant="outline" className="w-fit mx-auto sm:mx-0">
                MEMBER
              </Badge>
            )}
          </div>
          <p className="text-xs text-zinc-400 font-mono flex items-center justify-center sm:justify-start gap-1.5">
            <Mail className="w-3.5 h-3.5 text-zinc-500" />
            <span>{profile?.email || session.user.email}</span>
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-3 text-xs">
            <div className="px-3 py-1.5 rounded-lg bg-[#0b0b0e] border border-zinc-800 flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-orange-400" />
              <span className="text-zinc-400">คำสั่งซื้อ:</span>
              <strong className="text-white font-mono">
                {profile?.orderCount ?? 0} รายการ ({formatPrice(profile?.totalSpent ?? 0)})
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {isAdmin && (
          <Link
            href="/admin"
            className="p-5 rounded-xl bg-[#131318] border border-orange-500/40 hover:border-orange-500 flex items-center justify-between transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-orange-500/15 flex items-center justify-center text-orange-400">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">ระบบจัดการร้าน (Admin)</h3>
                <p className="text-xs text-zinc-400">จัดการสินค้า สลิปโอนเงิน และยอดขาย</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-orange-400" />
          </Link>
        )}

        <Link
          href="/profile/orders"
          className="p-5 rounded-xl bg-[#131318] border border-zinc-800 hover:border-orange-500/50 flex items-center justify-between transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-orange-400">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">ประวัติคำสั่งซื้อ & พัสดุ</h3>
              <p className="text-xs text-zinc-400">เช็กสถานะสลิป เลข Tracking และสั่งซื้อซ้ำ</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-zinc-500" />
        </Link>
      </div>

      {/* Edit Profile & Default Address */}
      <form
        onSubmit={handleSaveProfile}
        className="p-6 rounded-xl bg-[#131318] border border-zinc-800 space-y-5"
      >
        <div className="flex items-center gap-2 border-b border-zinc-800 pb-3">
          <MapPin className="w-4 h-4 text-orange-400" />
          <h2 className="text-sm font-bold text-white">
            แก้ไขชื่อผู้ใช้ & ที่อยู่จัดส่งเริ่มต้น
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <label className="text-zinc-400">ชื่อแสดงผล</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg px-3 py-2.5 text-zinc-100 focus:border-orange-500 outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-zinc-400">เบอร์โทรศัพท์</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="08X-XXX-XXXX"
              className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg px-3 py-2.5 text-zinc-100 font-mono focus:border-orange-500 outline-none"
            />
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label className="text-zinc-400">ที่อยู่จัดส่งเริ่มต้น</label>
            <textarea
              rows={2}
              value={defaultAddress}
              onChange={(e) => setDefaultAddress(e.target.value)}
              placeholder="บ้านเลขที่, ซอย, ถนน, ตำบล/แขวง, อำเภอ/เขต"
              className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 focus:border-orange-500 outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-zinc-400">จังหวัด (77 จังหวัด)</label>
            <select
              value={defaultProvince}
              onChange={(e) => setDefaultProvince(e.target.value)}
              className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg px-3 py-2.5 text-zinc-100 focus:border-orange-500 outline-none"
            >
              {THAI_PROVINCES.map((prov) => (
                <option key={prov} value={prov}>
                  {prov}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-zinc-400">
              รหัสไปรษณีย์{" "}
              {THAI_PROVINCE_POSTAL_PREFIX[defaultProvince] && (
                <span className="text-zinc-500 font-mono">
                  (ขึ้นต้นด้วย {THAI_PROVINCE_POSTAL_PREFIX[defaultProvince].join(", ")})
                </span>
              )}
            </label>
            <input
              type="text"
              maxLength={5}
              inputMode="numeric"
              value={defaultPostalCode}
              onChange={(e) =>
                setDefaultPostalCode(e.target.value.replace(/\D/g, "").slice(0, 5))
              }
              placeholder="10110"
              className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg px-3 py-2.5 text-zinc-100 font-mono focus:border-orange-500 outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <Button type="submit" variant="default" size="sm" disabled={saving} className="gap-2">
            <Save className="w-4 h-4" />
            <span>{saving ? "กำลังบันทึก..." : "บันทึกข้อมูล"}</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              useCartStore.getState().resetLocalCart();
              useWishlistStore.getState().resetWishlist();
              signOut({ callbackUrl: "/" });
            }}
            className="text-red-400 hover:text-red-300 hover:bg-red-950/30 gap-1.5"
          >
            <LogOut className="w-4 h-4" />
            <span>ออกจากระบบ</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
