"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, ArrowLeft, Loader2, CheckCircle2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState("");
  const [devResetUrl, setDevResetUrl] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error("กรุณากรอกอีเมล");
      return;
    }

    setIsLoading(true);
    setSubmittedMessage("");
    setDevResetUrl("");

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "ไม่สามารถส่งคำขอได้");
        return;
      }

      setSubmittedMessage(
        data.message || "ส่งลิงก์รีเซ็ตรหัสผ่านเรียบร้อยแล้ว กรุณาตรวจสอบอีเมลของคุณ"
      );
      if (data.devResetUrl) {
        setDevResetUrl(data.devResetUrl);
      }
      toast.success("ดำเนินการเรียบร้อยแล้ว");
    } catch {
      toast.error("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md p-6 sm:p-8 rounded-xl bg-[#131318] border border-zinc-800 space-y-6">
        <div className="space-y-2">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-orange-400"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>กลับหน้าเข้าสู่ระบบ</span>
          </Link>
          <h1 className="text-2xl font-bold text-white font-display">
            ลืมรหัสผ่าน
          </h1>
          <p className="text-xs text-zinc-400 leading-relaxed">
            กรอกอีเมลที่ใช้สมัครสมาชิก เพื่อรับลิงก์สำหรับตั้งรหัสผ่านใหม่ (ลิงก์มีอายุ 30 นาที)
          </p>
        </div>

        {submittedMessage ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-400" />
              <div className="space-y-1">
                <div className="font-bold">ส่งคำขอเรียบร้อยแล้ว</div>
                <p className="leading-relaxed text-emerald-200/90">{submittedMessage}</p>
              </div>
            </div>

            {devResetUrl && (
              <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-500/30 text-xs space-y-2">
                <div className="font-bold text-orange-300">
                  โหมดทดสอบ (ยังไม่ได้ตั้งค่า GMAIL_USER หรือ RESEND_API_KEY)
                </div>
                <p className="text-[11px] text-zinc-300">
                  คลิกลิงก์ด้านล่างเพื่อทดสอบหน้าตั้งรหัสผ่านใหม่ได้ทันที:
                </p>
                <Link
                  href={devResetUrl}
                  className="inline-flex items-center gap-1.5 text-orange-400 hover:underline font-semibold break-all"
                >
                  <span>เปิดหน้าตั้งรหัสผ่านใหม่</span>
                  <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
                </Link>
              </div>
            )}

            <Button
              type="button"
              variant="outline"
              size="default"
              onClick={() => {
                setSubmittedMessage("");
                setDevResetUrl("");
              }}
              className="w-full"
            >
              ส่งคำขออีกครั้ง
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <label className="text-zinc-300 font-semibold">อีเมล (Email)</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg pl-10 pr-4 py-2.5 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-orange-500"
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
                  <span>กำลังส่งคำขอ...</span>
                </>
              ) : (
                <span>ส่งลิงก์รีเซ็ตรหัสผ่าน</span>
              )}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
