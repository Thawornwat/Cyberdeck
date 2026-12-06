import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { requireAdmin } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user: adminUser, errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    const resolvedParams = await params;
    const userId = resolvedParams.id;
    const body = await req.json();

    if (adminUser?.id === userId && body.role !== undefined && body.role !== "ADMIN") {
      return NextResponse.json(
        { error: "ไม่สามารถลดสิทธิ์แอดมินของบัญชีตัวเองได้" },
        { status: 400 }
      );
    }

    const updateData: Record<string, any> = {};
    if (body.name !== undefined) updateData.name = body.name?.trim() || null;
    if (body.email !== undefined) updateData.email = body.email.trim().toLowerCase();
    if (body.role !== undefined) updateData.role = body.role === "ADMIN" ? "ADMIN" : "USER";
    if (body.password && body.password.trim()) {
      updateData.password = await bcrypt.hash(body.password.trim(), 10);
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: "อัปเดตข้อมูลผู้ใช้งานสำเร็จ",
      user: updated,
    });
  } catch (error: any) {
    console.error("Update User Error:", error);
    return NextResponse.json(
      { error: error?.message || "ไม่สามารถอัปเดตข้อมูลผู้ใช้ได้" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user: adminUser, errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    const resolvedParams = await params;
    const userId = resolvedParams.id;

    if (adminUser?.id === userId) {
      return NextResponse.json(
        { error: "ไม่สามารถลบบัญชีที่กำลังใช้งานอยู่ได้" },
        { status: 400 }
      );
    }

    await prisma.account.deleteMany({ where: { userId } });
    await prisma.session.deleteMany({ where: { userId } });
    await prisma.cartItem.deleteMany({ where: { userId } });
    await prisma.review.deleteMany({ where: { userId } });

    await prisma.user.delete({
      where: { id: userId },
    });

    return NextResponse.json({
      success: true,
      message: "ลบผู้ใช้งานสำเร็จ",
    });
  } catch (error: any) {
    console.error("Delete User Error:", error);
    return NextResponse.json(
      { error: error?.message || "ไม่สามารถลบผู้ใช้งานได้" },
      { status: 500 }
    );
  }
}
