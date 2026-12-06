import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    const resolvedParams = await params;
    const brandId = resolvedParams.id;
    const body = await req.json();

    const updateData: Record<string, any> = {};
    if (body.name !== undefined) updateData.name = body.name.trim();
    if (body.slug !== undefined) updateData.slug = body.slug.trim();
    if (body.tagline !== undefined) updateData.tagline = body.tagline.trim();
    if (body.badge !== undefined) updateData.badge = body.badge.trim();
    if (body.icon !== undefined) updateData.icon = body.icon;
    if (body.color !== undefined) updateData.color = body.color;
    if (body.order !== undefined) updateData.order = Number(body.order);
    if (body.isActive !== undefined) updateData.isActive = Boolean(body.isActive);

    const updated = await prisma.brand.update({
      where: { id: brandId },
      data: updateData,
    });

    revalidatePath("/");
    revalidatePath("/products");

    return NextResponse.json({
      success: true,
      message: "แก้ไขข้อมูลแบรนด์สำเร็จ",
      brand: updated,
    });
  } catch (error: any) {
    console.error("Update Brand Error:", error);
    return NextResponse.json(
      { error: error?.message || "ไม่สามารถอัปเดตแบรนด์ได้" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    const resolvedParams = await params;
    const brandId = resolvedParams.id;

    await prisma.brand.delete({
      where: { id: brandId },
    });

    revalidatePath("/");
    revalidatePath("/products");

    return NextResponse.json({
      success: true,
      message: "ลบแบรนด์สำเร็จ",
    });
  } catch (error: any) {
    console.error("Delete Brand Error:", error);
    return NextResponse.json(
      { error: error?.message || "ไม่สามารถลบแบรนด์ได้" },
      { status: 500 }
    );
  }
}
