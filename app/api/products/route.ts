import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { formatDbProduct } from "@/lib/product-helpers";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category")?.trim().slice(0, 60);
    const search = searchParams.get("search")?.trim().slice(0, 100);

    const where: any = { isActive: true };

    const brand = searchParams.get("brand")?.trim().slice(0, 60);

    if (category && category !== "all") {
      where.category = { slug: category };
    }

    if (brand && brand !== "all") {
      where.brand = { contains: brand, mode: "insensitive" };
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { brand: { contains: search, mode: "insensitive" } },
        { model: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { cpu: { contains: search, mode: "insensitive" } },
        { gpu: { contains: search, mode: "insensitive" } },
        { storage: { contains: search, mode: "insensitive" } },
        { ram: { contains: search, mode: "insensitive" } },
      ];
    }

    const dbProducts = await prisma.product.findMany({
      where,
      include: {
        images: { orderBy: { order: "asc" } },
        category: true,
        reviews: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const formatted = dbProducts.map(formatDbProduct);
    return NextResponse.json({ success: true, data: formatted });
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json({ success: false, data: [] }, { status: 500 });
  }
}
