import React from "react";
import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 px-4">
      <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
      <p className="text-xs text-zinc-400 tracking-wider font-mono uppercase">
        กำลังโหลดข้อมูล...
      </p>
    </div>
  );
}
