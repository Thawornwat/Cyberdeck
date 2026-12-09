"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { toast } from "sonner";
import {
  ShoppingCart,
  Search,
  Scale,
  Menu,
  X,
  ShieldCheck,
  User,
  LogOut,
  ChevronDown,
  ShoppingBag,
  Package,
  Heart,
} from "lucide-react";
import { useCartStore } from "@/lib/cart-store";
import { useWishlistStore } from "@/lib/wishlist-store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SearchModal } from "@/components/layout/SearchModal";

export function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();

  const { data: session, status } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "ADMIN";
  const rawCartItems = useCartStore((state) => state.getTotalItems());
  const rawWishlistItems = useWishlistStore((state) => state.getTotalItems());
  const totalCartItems = mounted && status === "authenticated" ? rawCartItems : 0;
  const totalWishlistItems = mounted && status === "authenticated" ? rawWishlistItems : 0;
  const setIsCartOpen = useCartStore((state) => state.setIsOpen);

  const handleOpenCart = () => {
    if (isAdmin) {
      toast.info("บัญชี Admin สามารถดูหน้าร้านได้อย่างเดียว ไม่สามารถสั่งซื้อสินค้าได้");
      return;
    }
    if (status !== "authenticated") {
      toast.error("กรุณาเข้าสู่ระบบหรือสมัครสมาชิกก่อนใช้งานตะกร้าสินค้า");
      router.push(`/login?callbackUrl=${encodeURIComponent(pathname || "/")}`);
      return;
    }
    setIsCartOpen(true);
  };

  const handleSignOut = () => {
    useCartStore.getState().resetLocalCart();
    useWishlistStore.getState().resetWishlist();
    signOut({ callbackUrl: "/" });
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const navLinks = isAdmin
    ? [
        { name: "หน้าแรก", href: "/" },
        { name: "สินค้าทั้งหมด", href: "/products" },
        { name: "เปรียบเทียบสเปก", href: "/compare" },
        { name: "Dashboard Admin", href: "/admin" },
      ]
    : [
        { name: "หน้าแรก", href: "/" },
        { name: "สินค้าทั้งหมด", href: "/products" },
        { name: "เปรียบเทียบสเปก", href: "/compare" },
      ];

  const isAdminPage = pathname?.startsWith("/admin");

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full transition-colors duration-200 border-b ${
          isScrolled
            ? "bg-[#0b0b0e]/95 backdrop-blur-md border-zinc-800 py-3"
            : "bg-[#0b0b0e]/85 backdrop-blur-sm border-zinc-900 py-3.5"
        }`}
      >
        <div
          className={`${
            isAdminPage ? "max-w-[1680px] px-3 sm:px-8 lg:px-10" : "max-w-7xl px-3 sm:px-6 lg:px-8"
          } mx-auto flex items-center justify-between gap-2 sm:gap-4`}
        >
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 sm:gap-3 group flex-shrink-0">
            <div className="relative w-8 h-8 sm:w-10 sm:h-10 rounded-lg overflow-hidden border border-zinc-800 group-hover:border-orange-500/60 transition-colors flex-shrink-0 bg-[#131318]">
              <img
                src="/logo.png"
                alt="CYBERDECK Logo"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-sm sm:text-lg font-bold tracking-wider font-display text-white whitespace-nowrap">
                CYBER<span className="text-orange-500">DECK</span>
              </span>
              <span className="hidden sm:block text-[10px] tracking-widest text-zinc-400 uppercase -mt-1 font-mono">
                Handheld Hardware
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1 bg-[#131318] border border-zinc-800 rounded-lg px-1.5 py-1">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    isActive
                      ? "bg-orange-500 text-zinc-950"
                      : "text-zinc-300 hover:text-white hover:bg-zinc-800/80"
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>

          {/* Right Action Icons */}
          <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
            {/* Search Trigger */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsSearchOpen(true)}
              className="w-9 h-9 sm:w-10 sm:h-10 text-zinc-300 hover:text-orange-400"
              title="ค้นหาสินค้า"
            >
              <Search className="w-4 h-4" />
            </Button>

            {/* Wishlist Link (hidden on <sm mobile to prevent top bar crowding, and hidden for Admin) */}
            {!isAdmin && (
              <Link href="/wishlist" className="hidden sm:inline-flex">
                <Button
                  variant="ghost"
                  size="icon"
                  className="relative text-zinc-300 hover:text-orange-400"
                  title="รายการโปรด"
                >
                  <Heart className="w-4 h-4" />
                  {totalWishlistItems > 0 && (
                    <span className="absolute top-1 right-1 flex items-center justify-center min-w-4 h-4 px-1 text-[10px] font-bold bg-orange-500 text-zinc-950 rounded-full">
                      {totalWishlistItems}
                    </span>
                  )}
                </Button>
              </Link>
            )}

            {/* Cart Trigger (hidden for Admin) */}
            {!isAdmin && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleOpenCart}
                className="relative h-9 rounded-lg px-2.5 sm:px-3 border-zinc-800 bg-[#131318] hover:border-orange-500/60 hover:bg-zinc-900 text-zinc-100"
              >
                <ShoppingCart className="w-4 h-4 text-orange-400" />
                <span className="hidden sm:inline text-xs font-semibold">ตะกร้า</span>
                {totalCartItems > 0 && (
                  <span className="flex items-center justify-center min-w-4 h-4 sm:min-w-5 sm:h-5 px-1 sm:px-1.5 text-[10px] sm:text-[11px] font-bold bg-orange-500 text-zinc-950 rounded-md font-mono">
                    {totalCartItems}
                  </span>
                )}
              </Button>
            )}

            {/* User Account / Login */}
            {status === "authenticated" && session?.user ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-2 p-1 pr-2.5 rounded-lg bg-[#131318] border border-zinc-800 hover:border-orange-500/50 text-zinc-200 transition-colors cursor-pointer"
                >
                  {session.user.image ? (
                    <img
                      src={session.user.image}
                      alt={session.user.name || "User"}
                      className="w-7 h-7 rounded-md object-cover border border-zinc-700"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-md bg-orange-500 flex items-center justify-center text-zinc-950 font-bold text-xs">
                      {session.user.name ? session.user.name[0].toUpperCase() : "U"}
                    </div>
                  )}
                  <span className="text-xs font-semibold max-w-[90px] truncate hidden sm:inline">
                    {session.user.name || "Member"}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-60 rounded-xl bg-[#131318] border border-zinc-800 shadow-2xl p-2 z-50 text-xs space-y-1">
                    <div className="p-2.5 border-b border-zinc-800">
                      <div className="font-bold text-white truncate">{session.user.name}</div>
                      <div className="text-[11px] text-zinc-400 font-mono truncate">
                        {session.user.email}
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        {isAdmin ? (
                          <Badge variant="orange" className="text-[10px] py-0 px-2">
                            ADMIN
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px] py-0 px-2">
                            MEMBER
                          </Badge>
                        )}
                      </div>
                    </div>

                    {isAdmin && (
                      <Link
                        href="/admin"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-orange-300 bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/30 transition-colors font-bold"
                      >
                        <ShieldCheck className="w-4 h-4 text-orange-400 flex-shrink-0" />
                        <span>จัดการระบบร้าน (Admin)</span>
                      </Link>
                    )}

                    {!isAdmin && (
                      <>
                        <Link
                          href="/profile/orders"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                        >
                          <Package className="w-4 h-4 text-orange-400" />
                          <span>คำสั่งซื้อของฉัน</span>
                        </Link>

                        <Link
                          href="/profile"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                        >
                          <User className="w-4 h-4 text-zinc-400" />
                          <span>โปรไฟล์ & ที่อยู่จัดส่ง</span>
                        </Link>

                        <Link
                          href="/wishlist"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                        >
                          <Heart className="w-4 h-4 text-zinc-400" />
                          <span>รายการโปรด ({totalWishlistItems})</span>
                        </Link>

                        <Link
                          href="/products"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                        >
                          <ShoppingBag className="w-4 h-4 text-zinc-400" />
                          <span>แค็ตตาล็อกสินค้า</span>
                        </Link>
                      </>
                    )}

                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        handleSignOut();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-red-400 hover:bg-red-950/40 hover:text-red-300 transition-colors text-left cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>ออกจากระบบ</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link href="/login">
                <Button
                  variant="default"
                  size="sm"
                  className="h-9 rounded-lg text-[11px] sm:text-xs font-bold gap-1 sm:gap-1.5 px-2.5 sm:px-3.5"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>เข้าสู่ระบบ</span>
                </Button>
              </Link>
            )}

            {/* Mobile Menu Toggle */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden w-9 h-9 text-zinc-300"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Dropdown */}
        {isMobileMenuOpen && (
          <div className="md:hidden bg-[#131318] border-b border-zinc-800 px-4 pt-3 pb-6 space-y-2">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`block px-3 py-2.5 rounded-lg text-sm font-semibold ${
                  pathname === link.href
                    ? "bg-orange-500 text-zinc-950"
                    : "text-zinc-200 hover:bg-zinc-800"
                }`}
              >
                {link.name}
              </Link>
            ))}

            <div className="pt-2 border-t border-zinc-800 space-y-2">
              {status === "authenticated" && session?.user ? (
                <>
                  <div className="px-3 py-2 bg-zinc-900 rounded-lg text-xs space-y-1 border border-zinc-800">
                    <div className="font-bold text-white flex items-center justify-between">
                      <span>{session.user.name}</span>
                      {isAdmin && (
                        <Badge variant="orange" className="text-[10px]">
                          ADMIN
                        </Badge>
                      )}
                    </div>
                    <div className="text-[11px] text-zinc-400 font-mono">{session.user.email}</div>
                  </div>

                  {isAdmin && (
                    <Link
                      href="/admin"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2 text-sm text-orange-400 font-bold px-3 py-2 bg-orange-500/10 rounded-lg border border-orange-500/30"
                    >
                      <ShieldCheck className="w-4 h-4 flex-shrink-0" />
                      <span>จัดการระบบร้าน (Admin)</span>
                    </Link>
                  )}

                  {!isAdmin && (
                    <>
                      <Link
                        href="/profile/orders"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex items-center gap-2 text-sm text-zinc-200 px-3 py-2"
                      >
                        <Package className="w-4 h-4 text-orange-400" />
                        <span>คำสั่งซื้อของฉัน</span>
                      </Link>
                      <Link
                        href="/profile"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex items-center gap-2 text-sm text-zinc-300 px-3 py-2"
                      >
                        <User className="w-4 h-4 text-zinc-400" />
                        <span>โปรไฟล์สมาชิก</span>
                      </Link>
                      <Link
                        href="/wishlist"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex items-center gap-2 text-sm text-zinc-300 px-3 py-2"
                      >
                        <Heart className="w-4 h-4 text-zinc-400" />
                        <span>รายการโปรด ({totalWishlistItems})</span>
                      </Link>
                    </>
                  )}
                  <button
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      handleSignOut();
                    }}
                    className="flex items-center gap-2 text-sm text-red-400 px-3 py-2 w-full text-left cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>ออกจากระบบ</span>
                  </button>
                </>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block w-full"
                >
                  <Button variant="default" size="sm" className="w-full text-xs font-bold gap-2">
                    <User className="w-4 h-4" />
                    <span>เข้าสู่ระบบด้วย Google</span>
                  </Button>
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
}
