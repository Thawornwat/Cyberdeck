"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, Store } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AdminViewOnlyNotice({ featureLabel = "หน้านี้" }: { featureLabel?: string }) {
  return (
    <div className="max-w-lg mx-auto px-4 py-24">
      <div className="p-8 rounded-2xl bg-[#131318] border border-orange-500/30 text-center space-y-5">
        <div className="w-14 h-14 rounded-xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400 mx-auto">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-bold text-white">โหมดผู้ดูแลระบบ (Admin)</h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            บัญชีผู้ดูแลระบบสามารถดูหน้าเว็บและจัดการร้านได้เท่านั้น ไม่สามารถใช้งาน{featureLabel}หรือสั่งซื้อสินค้าได้
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link href="/admin" className="flex-1">
            <Button variant="default" size="lg" className="w-full gap-2">
              <ShieldCheck className="w-4 h-4" />
              <span>ไปหน้าจัดการระบบ Admin</span>
            </Button>
          </Link>
          <Link href="/" className="flex-1">
            <Button variant="outline" size="lg" className="w-full gap-2">
              <Store className="w-4 h-4" />
              <span>ดูหน้าร้าน</span>
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
