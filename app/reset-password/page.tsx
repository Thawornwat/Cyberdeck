"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Eye, EyeOff, Loader2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const email = searchParams.get("email") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !email) {
      toast.error("ลิงก์ไม่ถูกต้องหรือข้อมูลไม่ครบถ้วน");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("รหัสผ่านยืนยันไม่ตรงกัน");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          token,
          newPassword,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "ไม่สามารถเปลี่ยนรหัสผ่านได้");
        return;
      }

      toast.success("เปลี่ยนรหัสผ่านสำเร็จ กำลังไปหน้าเข้าสู่ระบบ");
      router.push("/login");
    } catch {
      toast.error("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    } finally {
      setIsLoading(false);
    }
  };

  if (!token || !email) {
    return (
      <div className="w-full max-w-md p-8 rounded-xl bg-[#131318] border border-zinc-800 text-center space-y-4">
        <h1 className="text-xl font-bold text-white">ลิงก์รีเซ็ตรหัสผ่านไม่ถูกต้อง</h1>
        <p className="text-xs text-zinc-400">
          กรุณาขอลิงก์ตั้งรหัสผ่านใหม่อีกครั้ง
        </p>
        <Link href="/forgot-password">
          <Button variant="default" size="sm">
            ขอลิงก์ใหม่
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md p-8 rounded-xl bg-[#131318] border border-zinc-800 space-y-6">
      <div className="space-y-2">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-orange-400"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>กลับหน้าเข้าสู่ระบบ</span>
        </Link>
        <h1 className="text-2xl font-bold text-white font-display">
          ตั้งรหัสผ่านใหม่
        </h1>
        <p className="text-xs text-zinc-400 font-mono truncate">{email}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="space-y-1.5">
          <label className="text-zinc-300 font-semibold">
            รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              placeholder="••••••••"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg pl-10 pr-10 py-2.5 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-orange-500 font-mono"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-zinc-300 font-semibold">ยืนยันรหัสผ่านใหม่</label>
          <div className="relative">
            <Lock className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg pl-10 pr-4 py-2.5 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-orange-500 font-mono"
            />
          </div>
        </div>

        <Button
          type="submit"
          variant="default"
          size="lg"
          disabled={isLoading}
          className="w-full"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>กำลังบันทึกรหัสผ่าน...</span>
            </>
          ) : (
            <span>ยืนยันตั้งรหัสผ่านใหม่</span>
          )}
        </Button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <Suspense fallback={<div className="text-zinc-400 text-xs">กำลังโหลด...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
