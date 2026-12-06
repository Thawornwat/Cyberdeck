"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn, getSession, useSession } from "next-auth/react";
import { Lock, Mail, Eye, EyeOff, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

function LoginForm() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const currentRole = (session?.user as { role?: string } | undefined)?.role;
  const searchParams = useSearchParams();
  const rawCallback = searchParams.get("callbackUrl") || "/";
  const callbackUrl =
    rawCallback.startsWith("/") && !rawCallback.startsWith("//")
      ? rawCallback
      : "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/auth/providers-status", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => setGoogleEnabled(Boolean(data?.googleEnabled)))
      .catch(() => setGoogleEnabled(false));
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error("กรุณากรอกอีเมลและรหัสผ่าน");
      return;
    }

    setIsLoading(true);
    try {
      const result = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false,
      });

      if (result?.error) {
        toast.error("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
      } else {
        const nextSession = await getSession();
        const nextRole = (nextSession?.user as { role?: string } | undefined)?.role;
        toast.success("เข้าสู่ระบบสำเร็จ");
        if (callbackUrl.startsWith("/admin") && nextRole !== "ADMIN") {
          toast.info("บัญชีนี้ไม่ใช่ผู้ดูแลระบบ กำลังพากลับหน้าแรก");
          window.location.assign("/");
          return;
        }
        window.location.assign(nextRole === "ADMIN" && callbackUrl === "/" ? "/admin" : callbackUrl);
      }
    } catch {
      toast.error("เกิดข้อผิดพลาดในการเชื่อมต่อ");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (googleEnabled === false) {
      toast.error("ยังไม่ได้ตั้งค่า GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET ใน .env.local");
      return;
    }
    setIsGoogleLoading(true);
    await signIn("google", { callbackUrl });
  };

  return (
    <div className="w-full max-w-md p-8 rounded-xl bg-[#131318] border border-zinc-800 space-y-6">
      <div className="text-center space-y-2">
        <div className="w-14 h-14 rounded-xl overflow-hidden mx-auto border border-zinc-800 bg-[#0b0b0e]">
          <img
            src="/logo.png"
            alt="CYBERDECK Logo"
            className="w-full h-full object-cover"
          />
        </div>
        <h1 className="text-2xl font-bold text-white font-display">
          เข้าสู่ระบบ CYBER<span className="text-orange-500">DECK</span>
        </h1>
        <p className="text-xs text-zinc-400">
          เข้าสู่ระบบด้วยอีเมลหรือบัญชี Google
        </p>
      </div>

      {status === "authenticated" &&
        session?.user &&
        callbackUrl.startsWith("/admin") &&
        currentRole !== "ADMIN" && (
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 text-center leading-relaxed">
            ขณะนี้เข้าสู่ระบบด้วยบัญชีสมาชิกทั่วไป ({session.user.email}) — กรุณาเข้าสู่ระบบด้วยบัญชี ADMIN ด้านล่างเพื่อเข้าหน้าจัดการร้าน
          </div>
        )}

      {/* Email & Password Form (USER & ADMIN) */}
      <form onSubmit={handleLogin} className="space-y-4 text-xs">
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
              className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg pl-10 pr-4 py-2.5 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-orange-500 transition-colors"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-zinc-300 font-semibold">รหัสผ่าน (Password)</label>
            <Link href="/forgot-password" className="text-[11px] text-orange-400 hover:underline">
              ลืมรหัสผ่าน?
            </Link>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type={showPassword ? "text" : "password"}
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#0b0b0e] border border-zinc-800 rounded-lg pl-10 pr-10 py-2.5 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-orange-500 transition-colors font-mono"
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
              <span>กำลังตรวจสอบ...</span>
            </>
          ) : (
            <span>เข้าสู่ระบบ</span>
          )}
        </Button>
      </form>

      {/* Google Sign In */}
      <div className="space-y-3">
        <div className="relative flex items-center justify-center">
          <div className="border-t border-zinc-800 w-full" />
          <span className="bg-[#131318] px-3 text-[11px] text-zinc-500 uppercase tracking-wider">
            หรือ
          </span>
        </div>

        {googleEnabled === false && (
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-400" />
            <span>
              หากต้องการใช้ Google Login กรุณาใส่ <code className="font-mono">GOOGLE_CLIENT_SECRET</code> ให้ถูกต้องใน <code className="font-mono">.env.local</code>
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isGoogleLoading || googleEnabled === null}
          className="w-full py-2.5 px-4 rounded-lg bg-white hover:bg-zinc-100 text-zinc-900 text-xs font-bold flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
        >
          {isGoogleLoading ? (
            <Loader2 className="w-4 h-4 animate-spin text-zinc-700" />
          ) : (
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#EA4335"
                d="M12 5c1.54 0 2.93.56 4.02 1.48l3.01-3.01C17.21 1.76 14.77 1 12 1 7.5 1 3.66 3.56 1.77 7.28l3.66 2.84C6.31 7.23 8.91 5 12 5z"
              />
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.71 2.88c2.16-1.99 3.41-4.94 3.41-8.7z"
              />
              <path
                fill="#FBBC05"
                d="M5.43 14.88c-.24-.71-.37-1.46-.37-2.24 0-.78.13-1.54.37-2.24L1.77 7.56C.64 9.8 0 12.3 0 15c0 2.7.64 5.2 1.77 7.44l3.66-2.84z"
              />
              <path
                fill="#34A853"
                d="M12 23c3.24 0 5.95-1.08 7.93-2.91l-3.71-2.88c-1.07.73-2.44 1.16-4.22 1.16-3.09 0-5.69-2.23-6.57-5.12L1.77 16.08C3.66 19.8 7.5 22.36 12 23z"
              />
            </svg>
          )}
          <span>{isGoogleLoading ? "กำลังเชื่อมต่อ Google..." : "เข้าสู่ระบบด้วย Google"}</span>
        </button>
      </div>

      {/* Register Link */}
      <div className="text-center text-xs text-zinc-400 pt-3 border-t border-zinc-800">
        <span>ยังไม่มีบัญชีสมาชิก? </span>
        <Link href="/register" className="text-orange-400 hover:underline font-bold">
          สมัครสมาชิกใหม่
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <Suspense fallback={<div className="text-zinc-400 text-xs">กำลังโหลดแบบฟอร์ม...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
