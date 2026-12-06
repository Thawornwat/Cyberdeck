import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse || !user) return errorResponse!;

    const stats = await prisma.order.aggregate({
      where: { userId: user.id },
      _count: { id: true },
      _sum: { totalAmount: true },
    });

    return NextResponse.json({
      success: true,
      user: {
        ...user,
        orderCount: stats._count.id || 0,
        totalSpent: stats._sum.totalAmount || 0,
      },
    });
  } catch (error) {
    console.error("Fetch Profile Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถดึงข้อมูลโปรไฟล์ได้" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse || !user) return errorResponse!;

    const body = await req.json();
    const updateData: Record<string, string | null> = {};

    if (body.name !== undefined) updateData.name = String(body.name).trim() || user.name;
    if (body.phone !== undefined) updateData.phone = String(body.phone).trim() || null;
    if (body.defaultAddress !== undefined)
      updateData.defaultAddress = String(body.defaultAddress).trim() || null;
    if (body.defaultProvince !== undefined)
      updateData.defaultProvince = String(body.defaultProvince).trim() || null;
    if (body.defaultPostalCode !== undefined)
      updateData.defaultPostalCode = String(body.defaultPostalCode).trim() || null;

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        image: true,
        phone: true,
        defaultAddress: true,
        defaultProvince: true,
        defaultPostalCode: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: "บันทึกข้อมูลโปรไฟล์สำเร็จ",
      user: updated,
    });
  } catch (error) {
    console.error("Update Profile Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถอัปเดตข้อมูลโปรไฟล์ได้" },
      { status: 500 }
    );
  }
}
