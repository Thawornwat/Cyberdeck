import { NextResponse } from "next/server";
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
    const couponId = resolvedParams.id;
    const body = await req.json();

    const updateData: Record<string, any> = {};
    if (body.code !== undefined) updateData.code = body.code.trim().toUpperCase();
    if (body.type !== undefined) updateData.type = body.type;
    if (body.value !== undefined) updateData.value = Number(body.value);
    if (body.minPurchase !== undefined) updateData.minPurchase = Number(body.minPurchase);
    if (body.maxUses !== undefined) updateData.maxUses = body.maxUses ? Number(body.maxUses) : null;
    if (body.isActive !== undefined) updateData.isActive = Boolean(body.isActive);
    if (body.expiresAt !== undefined) updateData.expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;

    const updated = await prisma.coupon.update({
      where: { id: couponId },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      message: "อัปเดตโค้ดส่วนลดสำเร็จ",
      coupon: updated,
    });
  } catch (error: any) {
    console.error("Update Coupon Error:", error);
    return NextResponse.json(
      { error: error?.message || "ไม่สามารถอัปเดตโค้ดส่วนลดได้" },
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
    const couponId = resolvedParams.id;

    await prisma.coupon.delete({
      where: { id: couponId },
    });

    return NextResponse.json({
      success: true,
      message: "ลบโค้ดส่วนลดสำเร็จ",
    });
  } catch (error: any) {
    console.error("Delete Coupon Error:", error);
    return NextResponse.json(
      { error: error?.message || "ไม่สามารถลบโค้ดส่วนลดได้" },
      { status: 500 }
    );
  }
}
