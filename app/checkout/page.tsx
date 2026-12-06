"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  QrCode,
  ArrowLeft,
  Truck,
  Download,
  Tag,
  Upload,
  CheckCircle2,
  Loader2,
  LogIn,
} from "lucide-react";
import { useCartStore } from "@/lib/cart-store";
import { formatPrice } from "@/lib/utils";
import {
  generatePromptPayQR,
  PROMPTPAY_NAME,
  PROMPTPAY_NUMBER,
} from "@/lib/promptpay";
import { Button } from "@/components/ui/button";
import { AdminViewOnlyNotice } from "@/components/admin/AdminViewOnlyNotice";
import {
  THAI_PROVINCES,
  THAI_PROVINCE_POSTAL_PREFIX,
  validateShippingInfo,
} from "@/lib/shipping-validator";
import { toast } from "sonner";
import { useSession } from "next-auth/react";

export default function CheckoutPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "ADMIN";
  const {
    items,
    isLoading: cartLoading,
    getSubtotal,
    discountAmount,
    couponCode,
    clearCart,
    applyCoupon,
    removeCoupon,
  } = useCartStore();

  const [mounted, setMounted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState<string>("");
  const [isGeneratingQr, setIsGeneratingQr] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Payment Slip Upload
  const [slipUrl, setSlipUrl] = useState<string>("");
  const [isUploadingSlip, setIsUploadingSlip] = useState(false);

  // Coupon states
  const [inputCoupon, setInputCoupon] = useState("");
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [couponSuccess, setCouponSuccess] = useState("");

  // Form Fields
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [province, setProvince] = useState("กรุงเทพมหานคร");
  const [postalCode, setPostalCode] = useState("");
  const [note, setNote] = useState("");
  const [saveAddress, setSaveAddress] = useState(true);
  const [showFieldErrors, setShowFieldErrors] = useState(false);

  const shippingValidation = validateShippingInfo({
    name,
    phone,
    address,
    province,
    postalCode,
  });
  const fieldErrors = showFieldErrors ? shippingValidation.errors : {};
  const expectedPostalPrefixes = THAI_PROVINCE_POSTAL_PREFIX[province] || [];

  const subtotal = getSubtotal();
  const shippingFee = subtotal >= 2000 || subtotal === 0 ? 0 : 100;
  const finalTotal = Math.max(0, subtotal - discountAmount + shippingFee);

  // Pre-fill from DB user profile
  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/profile", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
          if (data.user.name) setName((prev) => prev || data.user.name);
          if (data.user.phone) setPhone((prev) => prev || data.user.phone);
          if (data.user.defaultAddress)
            setAddress((prev) => prev || data.user.defaultAddress);
          if (data.user.defaultProvince)
            setProvince(data.user.defaultProvince);
          if (data.user.defaultPostalCode)
            setPostalCode((prev) => prev || data.user.defaultPostalCode);
        }
      })
      .catch(() => {});
  }, [status]);

  useEffect(() => {
    if (finalTotal > 0) {
      setIsGeneratingQr(true);
      generatePromptPayQR(finalTotal)
        .then((url) => setQrCodeUrl(url))
        .catch((err) => console.error("Failed to generate QR:", err))
        .finally(() => setIsGeneratingQr(false));
    }
  }, [finalTotal]);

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

  const handleUploadSlip = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingSlip(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "slips");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        toast.error(data.error || "อัปโหลดสลิปไม่สำเร็จ");
        return;
      }
      setSlipUrl(data.url);
      toast.success("อัปโหลดรูปสลิปเรียบร้อยแล้ว");
    } catch {
      toast.error("เกิดข้อผิดพลาดในการอัปโหลดสลิป");
    } finally {
      setIsUploadingSlip(false);
    }
  };

  if (!mounted || status === "loading" || (status === "authenticated" && !isAdmin && cartLoading)) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
      </div>
    );
  }

  if (isAdmin) {
    return <AdminViewOnlyNotice featureLabel="หน้าชำระเงิน" />;
  }

  if (status === "unauthenticated" || !session?.user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20">
        <div className="p-8 rounded-xl bg-[#131318] border border-zinc-800 text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400 mx-auto">
            <LogIn className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-white">
              กรุณาเข้าสู่ระบบหรือสมัครสมาชิกก่อนสั่งซื้อ
            </h1>
            <p className="text-xs text-zinc-400 leading-relaxed">
              เพื่อผูกตะกร้าสินค้า ประวัติคำสั่งซื้อ ตรวจสลิปโอนเงิน และติดตามเลขพัสดุ
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <Link href="/login?callbackUrl=/checkout" className="flex-1">
              <Button variant="default" size="lg" className="w-full gap-2">
                <LogIn className="w-4 h-4" />
                <span>เข้าสู่ระบบ</span>
              </Button>
            </Link>
            <Link href="/register" className="flex-1">
              <Button variant="outline" size="lg" className="w-full">
                สมัครสมาชิก
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-2xl font-bold text-white">ไม่มีสินค้าในตะกร้า</h2>
        <p className="text-sm text-zinc-400">
          กรุณาเลือกสินค้าที่ต้องการก่อนดำเนินการชำระเงิน
        </p>
        <Link href="/products">
          <Button variant="default">เลือกซื้อสินค้า</Button>
        </Link>
      </div>
    );
  }

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setShowFieldErrors(true);

    if (!shippingValidation.valid) {
      toast.error(shippingValidation.firstError || "กรุณากรอกข้อมูลที่อยู่จัดส่งจริงให้ครบถ้วน");
      return;
    }

    if (!slipUrl) {
      toast.error("กรุณาสแกน QR PromptPay และอัปโหลดรูปสลิปโอนเงินก่อนยืนยัน");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((item) => ({
            productId: item.productId || item.id,
            id: item.id,
            name: item.name,
            quantity: item.quantity,
          })),
          customer: {
            name,
            phone,
            address,
            province,
            postalCode,
          },
          paymentMethod: "promptpay",
          paymentSlipUrl: slipUrl,
          couponCode,
          note,
          saveAddress,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "เกิดข้อผิดพลาดในการสั่งซื้อ");
        setIsSubmitting(false);
        return;
      }

      clearCart();
      setIsSubmitting(false);
      toast.success("ส่งคำสั่งซื้อและสลิปโอนเงินสำเร็จ!");
      router.push(`/order/${data.orderNumber}`);
    } catch {
      toast.error("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center gap-4 mb-8">
        <Link
          href="/products"
          className="p-2 rounded-lg bg-[#131318] border border-zinc-800 text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white font-display">
            ชำระเงิน & ยืนยันคำสั่งซื้อ
          </h1>
          <p className="text-xs text-zinc-400">
            สั่งซื้อในนามบัญชี {session.user.email}
          </p>
        </div>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Shipping & PromptPay QR */}
        <div className="lg:col-span-7 space-y-6">
          {/* Shipping Info */}
          <div className="p-6 rounded-xl bg-[#131318] border border-zinc-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Truck className="w-4 h-4 text-orange-400" />
                <span>1. ข้อมูลผู้รับและที่อยู่จัดส่งจริง</span>
              </h3>
              {shippingValidation.valid ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
                  <CheckCircle2 className="w-3 h-3" />
                  ข้อมูลจัดส่งถูกต้องครบถ้วน
                </span>
              ) : (
                <span className="text-[11px] text-zinc-500">
                  ตรวจสอบชื่อ เบอร์ไทย ที่อยู่ และรหัสไปรษณีย์ตามจังหวัดจริง
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className="space-y-1">
                <label className="text-zinc-400">ชื่อ - นามสกุล ผู้รับ *</label>
                <input
                  type="text"
                  required
                  placeholder="ชื่อจริง นามสกุลจริง (เว้นวรรค)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`w-full bg-[#0b0b0e] border rounded-lg px-3 py-2.5 text-zinc-100 focus:outline-none ${
                    fieldErrors.name
                      ? "border-red-500/80 focus:border-red-400"
                      : "border-zinc-800 focus:border-orange-500"
                  }`}
                />
                {fieldErrors.name && (
                  <p className="text-[11px] text-red-400">{fieldErrors.name}</p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-zinc-400">เบอร์โทรศัพท์ (ไทย 9–10 หลัก) *</label>
                <input
                  type="tel"
                  required
                  placeholder="08X-XXX-XXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={`w-full bg-[#0b0b0e] border rounded-lg px-3 py-2.5 text-zinc-100 focus:outline-none font-mono ${
                    fieldErrors.phone
                      ? "border-red-500/80 focus:border-red-400"
                      : "border-zinc-800 focus:border-orange-500"
                  }`}
                />
                {fieldErrors.phone && (
                  <p className="text-[11px] text-red-400">{fieldErrors.phone}</p>
                )}
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="text-zinc-400">
                  ที่อยู่จัดส่ง * (ต้องระบุบ้านเลขที่ ซอย/ถนน ตำบล/แขวง อำเภอ/เขต)
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="เช่น 99/12 หมู่ 4 ถ.สุขุมวิท แขวงคลองตัน เขตคลองเตย"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className={`w-full bg-[#0b0b0e] border rounded-lg px-3 py-2 text-zinc-100 focus:outline-none ${
                    fieldErrors.address
                      ? "border-red-500/80 focus:border-red-400"
                      : "border-zinc-800 focus:border-orange-500"
                  }`}
                />
                {fieldErrors.address && (
                  <p className="text-[11px] text-red-400">{fieldErrors.address}</p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-zinc-400">จังหวัด (77 จังหวัดในไทย) *</label>
                <select
                  required
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className={`w-full bg-[#0b0b0e] border rounded-lg px-3 py-2.5 text-zinc-100 focus:outline-none ${
                    fieldErrors.province
                      ? "border-red-500/80 focus:border-red-400"
                      : "border-zinc-800 focus:border-orange-500"
                  }`}
                >
                  {THAI_PROVINCES.map((prov) => (
                    <option key={prov} value={prov}>
                      {prov}
                    </option>
                  ))}
                </select>
                {fieldErrors.province && (
                  <p className="text-[11px] text-red-400">{fieldErrors.province}</p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-zinc-400">
                  รหัสไปรษณีย์ *{" "}
                  {expectedPostalPrefixes.length > 0 && (
                    <span className="text-zinc-500 font-mono">
                      (ขึ้นต้นด้วย {expectedPostalPrefixes.join(", ")})
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  required
                  maxLength={5}
                  inputMode="numeric"
                  placeholder={expectedPostalPrefixes[0] ? `${expectedPostalPrefixes[0]}XXX` : "10110"}
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, "").slice(0, 5))}
                  className={`w-full bg-[#0b0b0e] border rounded-lg px-3 py-2.5 text-zinc-100 focus:outline-none font-mono ${
                    fieldErrors.postalCode
                      ? "border-red-500/80 focus:border-red-400"
                      : "border-zinc-800 focus:border-orange-500"
                  }`}
                />
                {fieldErrors.postalCode && (
                  <p className="text-[11px] text-red-400">{fieldErrors.postalCode}</p>
                )}
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="text-zinc-400">หมายเหตุถึงร้านค้า (ไม่บังคับ)</label>
                <input
                  type="text"
                  placeholder="เช่น ขอให้ตรวจเช็คเครื่องก่อนส่ง หรือเวลาที่สะดวกรับของ"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg px-3 py-2.5 text-zinc-100 focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={saveAddress}
                onChange={(e) => setSaveAddress(e.target.checked)}
                className="accent-orange-500"
              />
              <span>บันทึกที่อยู่นี้เป็นที่อยู่จัดส่งเริ่มต้นในโปรไฟล์</span>
            </label>
          </div>

          {/* PromptPay QR & Slip Upload */}
          <div className="p-6 rounded-xl bg-[#131318] border border-zinc-800 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <QrCode className="w-4 h-4 text-orange-400" />
                <span>2. สแกนจ่าย PromptPay QR และแนบสลิป</span>
              </h3>
              <span className="text-[11px] font-mono text-orange-400 bg-orange-500/10 border border-orange-500/30 px-2 py-0.5 rounded">
                PromptPay
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center bg-[#0b0b0e] border border-zinc-800 rounded-xl p-5">
              {/* QR */}
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="w-48 h-48 rounded-xl bg-white p-2.5 flex items-center justify-center">
                  {isGeneratingQr ? (
                    <Loader2 className="w-6 h-6 text-zinc-600 animate-spin" />
                  ) : qrCodeUrl ? (
                    <img
                      src={qrCodeUrl}
                      alt="PromptPay QR Code"
                      className="w-full h-full object-contain"
                    />
                  ) : null}
                </div>
                {qrCodeUrl && (
                  <a
                    href={qrCodeUrl}
                    download={`CYBERDECK-QR-${finalTotal}.png`}
                    className="inline-flex items-center gap-1.5 text-xs text-orange-400 hover:underline font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>บันทึกรูป QR Code</span>
                  </a>
                )}
                <div className="text-[11px] text-zinc-400 space-y-0.5">
                  <div className="font-semibold text-zinc-200">{PROMPTPAY_NAME}</div>
                  <div className="font-mono">พร้อมเพย์: {PROMPTPAY_NUMBER}</div>
                  <div className="text-base font-bold text-orange-400 font-mono pt-1">
                    {formatPrice(finalTotal)}
                  </div>
                </div>
              </div>

              {/* Slip Upload */}
              <div className="space-y-3">
                <div className="text-xs font-semibold text-zinc-200">
                  อัปโหลดหลักฐานการโอนเงิน (สลิป) *
                </div>
                <p className="text-[11px] text-zinc-400 leading-relaxed">
                  รองรับไฟล์ JPG, PNG, WEBP ขนาดไม่เกิน 10MB เมื่อสั่งซื้อแล้วแอดมินจะตรวจสอบยอดเงินและอนุมัติการจัดส่ง
                </p>

                {slipUrl ? (
                  <div className="space-y-2">
                    <div className="relative rounded-lg overflow-hidden border border-emerald-500/40 bg-zinc-900 max-h-48 flex items-center justify-center">
                      <img
                        src={slipUrl}
                        alt="Uploaded payment slip"
                        className="max-h-48 object-contain"
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-emerald-400 flex items-center gap-1 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> แนบสลิปแล้ว
                      </span>
                      <label className="text-orange-400 hover:underline cursor-pointer font-semibold">
                        เปลี่ยนรูปสลิป
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleUploadSlip}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border border-dashed border-zinc-700 hover:border-orange-500/60 bg-[#131318] cursor-pointer transition-colors text-center">
                    {isUploadingSlip ? (
                      <>
                        <Loader2 className="w-6 h-6 text-orange-400 animate-spin" />
                        <span className="text-xs text-zinc-400">กำลังอัปโหลดสลิป...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-6 h-6 text-orange-400" />
                        <span className="text-xs font-semibold text-zinc-200">
                          คลิกเพื่อเลือกไฟล์สลิปโอนเงิน
                        </span>
                        <span className="text-[11px] text-zinc-500">
                          JPG, PNG, WEBP
                        </span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadSlip}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5">
          <div className="p-6 rounded-xl bg-[#131318] border border-zinc-800 space-y-5 sticky top-24">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              สรุปรายการสั่งซื้อ ({items.length})
            </h3>

            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
              {items.map((item) => (
                <div
                  key={`${item.productId}-${item.storageOption || "base"}`}
                  className="flex items-center justify-between gap-3 text-xs pb-3 border-b border-zinc-800"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-lg bg-[#0b0b0e] border border-zinc-800 p-1 flex-shrink-0 flex items-center justify-center">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-zinc-100 truncate">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-zinc-400 font-mono">
                        {item.storageOption ? `${item.storageOption} · ` : ""}x
                        {item.quantity}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono font-bold text-zinc-100 flex-shrink-0">
                    {formatPrice(item.price * item.quantity)}
                  </div>
                </div>
              ))}
            </div>

            {/* Coupon */}
            <div>
              {couponCode ? (
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-orange-500/10 border border-orange-500/30 text-xs">
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-orange-400" />
                    <span className="font-mono font-bold text-orange-300">
                      {couponCode}
                    </span>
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
                    className="text-zinc-400 hover:text-red-400 underline cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="กรอกโค้ดส่วนลด..."
                      value={inputCoupon}
                      onChange={(e) => setInputCoupon(e.target.value.toUpperCase())}
                      className="flex-1 bg-[#0b0b0e] border border-zinc-800 rounded-lg px-3 py-2 text-xs font-mono text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-orange-500"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={isApplyingCoupon || !inputCoupon.trim()}
                      onClick={handleApplyCoupon}
                      className="text-xs font-bold"
                    >
                      ใช้โค้ด
                    </Button>
                  </div>
                  {couponError && (
                    <p className="text-[11px] text-red-400">{couponError}</p>
                  )}
                  {couponSuccess && (
                    <p className="text-[11px] text-emerald-400">{couponSuccess}</p>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2 text-xs text-zinc-400 pt-2 border-t border-zinc-800">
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
                <span className="font-mono text-emerald-400 font-semibold">
                  {shippingFee === 0 ? "ส่งฟรี" : formatPrice(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-white pt-3 border-t border-zinc-800">
                <span>ยอดชำระสุทธิ</span>
                <span className="text-orange-400 font-mono text-xl">
                  {formatPrice(finalTotal)}
                </span>
              </div>
            </div>

            <Button
              type="submit"
              variant="default"
              size="lg"
              disabled={isSubmitting || isUploadingSlip}
              className="w-full"
            >
              {isSubmitting ? "กำลังบันทึกคำสั่งซื้อ..." : "ยืนยันการสั่งซื้อ"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
