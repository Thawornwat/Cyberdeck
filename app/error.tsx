"use client";

import React, { useEffect } from "react";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Runtime Error Caught:", error);
  }, [error]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full text-center space-y-6 bg-[#131318] border border-red-500/30 p-8 rounded-xl">
        <div className="w-14 h-14 mx-auto rounded-lg bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400">
          <AlertTriangle className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-bold text-white">เกิดข้อผิดพลาดในการโหลดข้อมูล</h1>
          <p className="text-xs text-zinc-400 leading-relaxed">
            ระบบพบปัญหาชั่วคราวในการประมวลผล กรุณาลองใหม่อีกครั้งหรือกลับสู่หน้าหลัก
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button variant="default" onClick={() => reset()} className="gap-2">
            <RefreshCw className="w-4 h-4" />
            <span>ลองใหม่อีกครั้ง</span>
          </Button>
          <Link href="/">
            <Button variant="outline" className="w-full sm:w-auto gap-2">
              <Home className="w-4 h-4" />
              <span>กลับหน้าแรก</span>
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
