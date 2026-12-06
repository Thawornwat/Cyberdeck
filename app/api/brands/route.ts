import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const DEFAULT_BRANDS = [
  {
    name: "Steam Deck",
    slug: "steam-deck",
    icon: "Gamepad2",
    badge: "SteamOS",
    tagline: "สุดยอด Console-like พกพาง่าย จอ OLED",
    color: "cyan",
    order: 0,
    isActive: true,
  },
  {
    name: "ASUS ROG Ally",
    slug: "rog-ally",
    icon: "Cpu",
    badge: "120Hz VRR",
    tagline: "พลังแรงสุด 120Hz แบตเตอรี่ 80Wh",
    color: "purple",
    order: 1,
    isActive: true,
  },
  {
    name: "Lenovo Legion Go",
    slug: "legion-go",
    icon: "MonitorPlay",
    badge: "8.8\" 144Hz",
    tagline: "จอใหญ่ 8.8 นิ้ว จอยถอดได้แบบ FPS",
    color: "amber",
    order: 2,
    isActive: true,
  },
  {
    name: "AYANEO",
    slug: "ayaneo",
    icon: "Laptop",
    badge: "Premium",
    tagline: "พรีเมียมดีไซน์ มีคีย์บอร์ดสไลด์ในตัว",
    color: "emerald",
    order: 3,
    isActive: true,
  },
  {
    name: "OneXPlayer",
    slug: "onexplayer",
    icon: "Layers",
    badge: "3-in-1",
    tagline: "3-in-1 นวัตกรรมแท็บเล็ตและเกมมิ่ง",
    color: "indigo",
    order: 4,
    isActive: true,
  },
  {
    name: "อุปกรณ์เสริม",
    slug: "accessories",
    icon: "Sparkles",
    badge: "Official",
    tagline: "Docking Station, เคสกันกระแทก, กระเป๋า",
    color: "rose",
    order: 5,
    isActive: true,
  },
];

export async function GET() {
  try {
    let brands = await prisma.brand.findMany({
      where: { isActive: true },
      orderBy: { order: "asc" },
    });

    // If no brands exist yet in database, seed defaults once
    if (brands.length === 0) {
      const count = await prisma.brand.count();
      if (count === 0) {
        for (const item of DEFAULT_BRANDS) {
          await prisma.brand.create({ data: item }).catch(() => {});
        }
        brands = await prisma.brand.findMany({
          where: { isActive: true },
          orderBy: { order: "asc" },
        });
      }
    }

    return NextResponse.json({ success: true, brands });
  } catch (error) {
    console.error("Fetch Brands Error:", error);
    return NextResponse.json({ success: false, brands: [] }, { status: 500 });
  }
}
