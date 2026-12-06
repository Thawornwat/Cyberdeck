import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    const brands = await prisma.brand.findMany({
      orderBy: { order: "asc" },
    });
    return NextResponse.json({ success: true, brands });
  } catch (error) {
    console.error("Fetch Admin Brands Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถดึงข้อมูลแบรนด์ได้" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const { errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    const body = await req.json();
    const { name, slug, tagline, badge, icon, color, order, isActive } = body;

    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: "กรุณาระบุชื่อแบรนด์" },
        { status: 400 }
      );
    }

    const generatedSlug =
      slug?.trim() ||
      name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const existing = await prisma.brand.findFirst({
      where: {
        OR: [{ slug: generatedSlug }, { name: name.trim() }],
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "ชื่อแบรนด์หรือ Slug นี้มีอยู่ในระบบแล้ว" },
        { status: 400 }
      );
    }

    const maxOrderBrand = await prisma.brand.findFirst({
      orderBy: { order: "desc" },
    });
    const nextOrder =
      order !== undefined ? Number(order) : (maxOrderBrand?.order ?? 0) + 1;

    const newBrand = await prisma.brand.create({
      data: {
        name: name.trim(),
        slug: generatedSlug,
        tagline: tagline?.trim() || "",
        badge: badge?.trim() || "",
        icon: icon || "Gamepad2",
        color: color || "orange",
        order: nextOrder,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
      },
    });

    revalidatePath("/");
    revalidatePath("/products");

    return NextResponse.json({
      success: true,
      message: "เพิ่มแบรนด์ใหม่สำเร็จ",
      brand: newBrand,
    });
  } catch (error: any) {
    console.error("Create Brand Error:", error);
    return NextResponse.json(
      { error: error?.message || "ไม่สามารถเพิ่มแบรนด์ได้" },
      { status: 500 }
    );
  }
}
