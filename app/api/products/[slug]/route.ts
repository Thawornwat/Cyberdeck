import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { formatDbProduct } from "@/lib/product-helpers";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    const product = await prisma.product.findFirst({
      where: {
        isActive: true,
        OR: [{ slug }, { id: slug }],
      },
      include: {
        images: { orderBy: { order: "asc" } },
        category: true,
        reviews: {
          select: { id: true, rating: true },
        },
      },
    });

    if (!product) {
      return NextResponse.json(
        { success: false, error: "ไม่พบสินค้านี้ในระบบ" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: formatDbProduct(product) });
  } catch (error) {
    console.error("Fetch Product By Slug Error:", error);
    return NextResponse.json(
      { success: false, error: "เกิดข้อผิดพลาดในการดึงข้อมูลสินค้า" },
      { status: 500 }
    );
  }
}
