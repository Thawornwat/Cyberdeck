import React from "react";
import Link from "next/link";
import { Home, ShoppingBag, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full text-center space-y-6 bg-[#131318] border border-zinc-800 p-8 rounded-xl">
        <div className="w-14 h-14 mx-auto rounded-lg bg-orange-500/10 border border-orange-500/30 flex items-center justify-center text-orange-400">
          <Terminal className="w-7 h-7" />
        </div>

        <div>
          <span className="text-5xl font-bold text-orange-500 font-mono tracking-tight">
            404
          </span>
          <h1 className="text-lg font-bold text-white mt-2">
            ไม่พบหน้าที่คุณต้องการ
          </h1>
          <p className="text-xs text-zinc-400 leading-relaxed mt-2">
            ลิงก์ที่คุณเข้าชมอาจถูกย้ายหรือไม่มีอยู่ในระบบ สามารถกลับหน้าแรกเพื่อเลือกดูสินค้าต่อได้ครับ
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/">
            <Button variant="default" className="w-full sm:w-auto gap-2">
              <Home className="w-4 h-4" />
              <span>กลับหน้าแรก</span>
            </Button>
          </Link>
          <Link href="/products">
            <Button variant="outline" className="w-full sm:w-auto gap-2">
              <ShoppingBag className="w-4 h-4" />
              <span>ดูสินค้าทั้งหมด</span>
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
