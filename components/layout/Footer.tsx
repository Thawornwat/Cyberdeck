"use client";

import React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { ShieldCheck, QrCode, ExternalLink } from "lucide-react";

export function Footer() {
  const { data: session } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "ADMIN";

  return (
    <footer className="bg-[#09090c] border-t border-zinc-800/90 text-zinc-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-zinc-800/80">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <Link href="/" className="inline-flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-lg overflow-hidden border border-zinc-800 group-hover:border-orange-500/60 transition-colors bg-[#131318]">
                <img
                  src="/logo.png"
                  alt="CYBERDECK Logo"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <span className="text-xl font-bold tracking-wider font-display text-white">
                  CYBER<span className="text-orange-500">DECK</span>
                </span>
                <p className="text-[11px] font-mono text-zinc-500 -mt-0.5">
                  PC HANDHELD & HARDWARE STORE
                </p>
              </div>
            </Link>

            <p className="text-xs text-zinc-400 leading-relaxed max-w-sm">
              ศูนย์จำหน่ายเครื่องเล่นเกม PC Handheld และอุปกรณ์เสริมคัดสรรคุณภาพ
              พร้อมข้อมูลเปรียบเทียบสเปกจริงสำหรับเกมเมอร์พกพา
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] text-zinc-300 bg-[#131318] border border-zinc-800 px-2.5 py-1.5 rounded-lg">
                <ShieldCheck className="w-3.5 h-3.5 text-orange-400" />
                <span>ประกันศูนย์ & ดูแลหลังการขาย</span>
              </div>
              <div className="inline-flex items-center gap-1.5 text-[11px] text-zinc-300 bg-[#131318] border border-zinc-800 px-2.5 py-1.5 rounded-lg">
                <QrCode className="w-3.5 h-3.5 text-orange-400" />
                <span>รองรับ PromptPay QR</span>
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
              เมนูร้านค้า
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/products" className="hover:text-orange-400 transition-colors">
                  สินค้าทั้งหมด
                </Link>
              </li>
              <li>
                <Link href="/compare" className="hover:text-orange-400 transition-colors">
                  เปรียบเทียบสเปกเครื่อง
                </Link>
              </li>
              {isAdmin ? (
                <li>
                  <Link href="/admin" className="text-orange-400 hover:underline font-semibold">
                    จัดการระบบร้าน (Admin)
                  </Link>
                </li>
              ) : (
                <>
                  <li>
                    <Link href="/wishlist" className="hover:text-orange-400 transition-colors">
                      รายการโปรด
                    </Link>
                  </li>
                  <li>
                    <Link href="/profile/orders" className="hover:text-orange-400 transition-colors">
                      ติดตามคำสั่งซื้อ
                    </Link>
                  </li>
                  <li>
                    <Link href="/profile" className="hover:text-orange-400 transition-colors">
                      โปรไฟล์สมาชิก
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* Contact Column */}
          <div className="md:col-span-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
              ติดต่อสอบถาม & สั่งซื้อ
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              สอบถามสเปก แนะนำรุ่นที่เหมาะกับเกมที่เล่น หรือแจ้งปัญหาคำสั่งซื้อได้โดยตรงผ่าน Facebook
            </p>
            <a
              href="https://www.facebook.com/thawornwat.paksee/?locale=th_TH"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-3 px-4 py-3 rounded-xl bg-[#131318] border border-zinc-800 hover:border-orange-500/60 text-zinc-100 transition-colors group"
            >
              <div className="w-8 h-8 rounded-lg bg-[#0b0b0e] border border-zinc-800 flex items-center justify-center text-orange-400 flex-shrink-0">
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
              </div>
              <div className="text-left">
                <div className="text-[11px] text-zinc-400">Facebook Official Contact</div>
                <div className="text-xs font-bold text-white group-hover:text-orange-400 transition-colors flex items-center gap-1">
                  <span>Thawornwat Paksee</span>
                  <ExternalLink className="w-3 h-3" />
                </div>
              </div>
            </a>
          </div>
        </div>

        {/* Copyright */}
        <div className="pt-6 text-xs text-zinc-500 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <p>© 2026 CYBERDECK Thailand. สงวนลิขสิทธิ์ทุกประการ</p>
          <p className="text-[11px] text-zinc-600">
            ศูนย์รวมเครื่องเล่นเกม PC Handheld ในประเทศไทย
          </p>
        </div>
      </div>
    </footer>
  );
}
