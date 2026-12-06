"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { signIn, useSession, getSession } from "next-auth/react";
import Link from "next/link";
import { ShieldCheck, Lock, Mail, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function AdminLoginPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "ADMIN";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (status === "authenticated" && isAdmin) {
      router.replace("/admin");
    }
  }, [status, isAdmin, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("กรุณากรอกอีเมลและรหัสผ่าน");
      return;
    }

    setIsLoading(true);
    setErrorMsg("");

    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (res?.error) {
        setErrorMsg("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
        toast.error("เข้าสู่ระบบแอดมินไม่สำเร็จ");
      } else {
        const nextSession = await getSession();
        const nextRole = (nextSession?.user as { role?: string } | undefined)?.role;
        if (nextRole !== "ADMIN") {
          setErrorMsg("บัญชีนี้ไม่มีสิทธิ์ระดับ ADMIN กรุณาเข้าสู่ระบบด้วยบัญชีผู้ดูแลระบบ");
          toast.error("บัญชีนี้ไม่มีสิทธิ์ระดับ ADMIN");
          return;
        }
        toast.success("เข้าสู่ระบบผู้ดูแลร้านสำเร็จ");
        window.location.assign("/admin");
      }
    } catch {
      setErrorMsg("เกิดข้อผิดพลาดในการเชื่อมต่อระบบ");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md p-8 rounded-xl bg-[#131318] border border-zinc-800 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400 mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-white font-display">
            CYBER<span className="text-orange-500">DECK</span> Admin Portal
          </h1>
          <p className="text-xs text-zinc-400">
            เข้าสู่ระบบสำหรับผู้ดูแลร้านค้า (Email/Password หรือบัญชี Google ที่มีสิทธิ์ ADMIN)
          </p>
        </div>

        {status === "authenticated" && session?.user && !isAdmin && !errorMsg && (
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 text-center leading-relaxed">
            ขณะนี้เข้าสู่ระบบด้วยบัญชีสมาชิกทั่วไป ({session.user.email}) กรุณากรอกบัญชีที่มีสิทธิ์ ADMIN ด้านล่างเพื่อสลับเข้าจัดการระบบ
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400 text-center">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="text-zinc-300 font-semibold">อีเมลแอดมิน</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                placeholder="admin@handheldstore.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg pl-10 pr-4 py-2.5 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-zinc-300 font-semibold">รหัสผ่าน</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg pl-10 pr-4 py-2.5 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-orange-500 font-mono"
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="default"
            size="lg"
            disabled={isLoading}
            className="w-full gap-2"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>เข้าสู่ระบบหลังบ้าน</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </Button>
        </form>

        <div className="pt-3 border-t border-zinc-800 text-center text-xs">
          <Link href="/login" className="text-zinc-400 hover:text-orange-400">
            &larr; กลับไปหน้าล็อกอินลูกค้า
          </Link>
        </div>
      </div>
    </div>
  );
}
