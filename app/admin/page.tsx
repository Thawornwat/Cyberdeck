"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useCartStore } from "@/lib/cart-store";
import { useWishlistStore } from "@/lib/wishlist-store";
import {
  ShieldCheck,
  TrendingUp,
  Package,
  ShoppingBag,
  Users,
  Tag,
  Layers,
  Lock,
  LogOut,
  Loader2,
  ExternalLink,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminOrder,
  AdminReviewItem,
  BrandItem,
  CouponItem,
  RawAdminProduct,
  UserItem,
} from "@/components/admin/types";
import { AdminOverviewTab } from "@/components/admin/AdminOverviewTab";
import { AdminOrdersTab } from "@/components/admin/AdminOrdersTab";
import { AdminProductsTab } from "@/components/admin/AdminProductsTab";
import {
  AdminBrandsTab,
  AdminCouponsTab,
  AdminReviewsTab,
  AdminUsersTab,
} from "@/components/admin/AdminCatalogMetaTabs";

type AdminTab =
  | "overview"
  | "orders"
  | "products"
  | "brands"
  | "coupons"
  | "users"
  | "reviews";

export default function AdminDashboardPage() {
  const { data: session, status } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "ADMIN";

  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [loading, setLoading] = useState(true);

  const [products, setProducts] = useState<RawAdminProduct[]>([]);
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [reviews, setReviews] = useState<AdminReviewItem[]>([]);

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [pRes, bRes, oRes, cRes, uRes, rRes] = await Promise.allSettled([
        fetch("/api/admin/products", { cache: "no-store" }),
        fetch("/api/admin/brands", { cache: "no-store" }),
        fetch("/api/orders", { cache: "no-store" }),
        fetch("/api/admin/coupons", { cache: "no-store" }),
        fetch("/api/admin/users", { cache: "no-store" }),
        fetch("/api/admin/reviews", { cache: "no-store" }),
      ]);

      if (pRes.status === "fulfilled" && pRes.value.ok) {
        const j = await pRes.value.json();
        setProducts(j.products || []);
      }
      if (bRes.status === "fulfilled" && bRes.value.ok) {
        const j = await bRes.value.json();
        setBrands(j.brands || []);
      }
      if (oRes.status === "fulfilled" && oRes.value.ok) {
        const j = await oRes.value.json();
        setOrders(j.orders || []);
      }
      if (cRes.status === "fulfilled" && cRes.value.ok) {
        const j = await cRes.value.json();
        setCoupons(j.coupons || []);
      }
      if (uRes.status === "fulfilled" && uRes.value.ok) {
        const j = await uRes.value.json();
        setUsers(j.users || []);
      }
      if (rRes.status === "fulfilled" && rRes.value.ok) {
        const j = await rRes.value.json();
        setReviews(j.reviews || []);
      }
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (status === "authenticated" && isAdmin) {
      loadAll();
    } else if (status !== "loading") {
      setLoading(false);
    }
  }, [status, isAdmin, loadAll]);

  if (status === "loading" || (isAdmin && loading && products.length === 0 && orders.length === 0)) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
        <p className="text-xs text-zinc-400 font-mono">กำลังโหลดระบบผู้ดูแลร้าน...</p>
      </div>
    );
  }

  if (status === "unauthenticated" || !session?.user || !isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center space-y-5">
        <div className="w-14 h-14 rounded-xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400 mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold text-white">จำกัดสิทธิ์เฉพาะผู้ดูแลระบบ</h1>
        <p className="text-xs text-zinc-400 leading-relaxed">
          บัญชีของคุณไม่มีสิทธิ์ระดับ ADMIN กรุณาเข้าสู่ระบบด้วยบัญชีผู้ดูแลร้านค้า
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/admin/login">
            <Button variant="default" size="sm">
              เข้าสู่ระบบ Admin
            </Button>
          </Link>
          <Link href="/">
            <Button variant="outline" size="sm">
              กลับหน้าร้าน
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const tabs: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    { id: "overview", label: "Dashboard", icon: TrendingUp },
    {
      id: "orders",
      label: "คำสั่งซื้อ & สลิป",
      icon: ShoppingBag,
      count: orders.filter((o) => o.paymentStatus === "VERIFYING").length,
    },
    { id: "products", label: "สินค้า", icon: Package, count: products.length },
    { id: "brands", label: "แบรนด์", icon: Layers, count: brands.length },
    { id: "coupons", label: "คูปอง", icon: Tag, count: coupons.length },
    { id: "users", label: "สมาชิก", icon: Users, count: users.length },
    { id: "reviews", label: "รีวิว", icon: MessageSquare, count: reviews.length },
  ];

  return (
    <div className="w-full max-w-[1680px] mx-auto px-4 sm:px-8 lg:px-10 py-8 sm:py-10 space-y-8">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400 flex-shrink-0">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white font-display tracking-tight">
              CYBER<span className="text-orange-500">DECK</span> Admin Console
            </h1>
            <p className="text-sm text-zinc-400 font-mono mt-0.5">
              ผู้ดูแลระบบ: {session.user.email}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/">
            <Button variant="outline" size="default" className="gap-2 text-sm px-4">
              <ExternalLink className="w-4 h-4" />
              <span>ดูหน้าร้าน</span>
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="default"
            onClick={() => {
              useCartStore.getState().resetLocalCart();
              useWishlistStore.getState().resetWishlist();
              signOut({ callbackUrl: "/" });
            }}
            className="text-red-400 hover:text-red-300 hover:bg-red-950/30 gap-2 text-sm px-4"
          >
            <LogOut className="w-4 h-4" />
            <span>ออกจากระบบ</span>
          </Button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-3 rounded-xl text-sm font-bold flex items-center gap-2.5 whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? "bg-orange-500 text-zinc-950 shadow-lg shadow-orange-500/15"
                  : "bg-[#131318] text-zinc-300 border border-zinc-800 hover:border-zinc-700 hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-md text-xs font-mono ${
                    active
                      ? "bg-zinc-950/20 text-zinc-950"
                      : "bg-zinc-900 text-orange-400 border border-zinc-800"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      {activeTab === "overview" && (
        <AdminOverviewTab
          orders={orders}
          products={products}
          users={users}
          onGoToOrders={() => setActiveTab("orders")}
          onGoToProducts={() => setActiveTab("products")}
          onGoToUsers={() => setActiveTab("users")}
        />
      )}
      {activeTab === "orders" && <AdminOrdersTab orders={orders} onRefresh={loadAll} />}
      {activeTab === "products" && (
        <AdminProductsTab products={products} onRefresh={loadAll} />
      )}
      {activeTab === "brands" && <AdminBrandsTab brands={brands} onRefresh={loadAll} />}
      {activeTab === "coupons" && (
        <AdminCouponsTab coupons={coupons} onRefresh={loadAll} />
      )}
      {activeTab === "users" && <AdminUsersTab users={users} onRefresh={loadAll} />}
      {activeTab === "reviews" && (
        <AdminReviewsTab reviews={reviews} onRefresh={loadAll} />
      )}
    </div>
  );
}
