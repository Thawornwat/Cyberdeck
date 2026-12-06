import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    const coupons = await prisma.coupon.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ success: true, coupons });
  } catch (error: any) {
    console.error("Fetch Coupons Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถดึงข้อมูลคูปองได้" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const { errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    const body = await req.json();
    const { code, type, value, minPurchase, maxUses, isActive, expiresAt } = body;

    if (!code || value === undefined) {
      return NextResponse.json(
        { error: "กรุณากรอกรหัสโค้ดและมูลค่าส่วนลด" },
        { status: 400 }
      );
    }

    const cleanCode = code.trim().toUpperCase();

    const existing = await prisma.coupon.findUnique({
      where: { code: cleanCode },
    });
    if (existing) {
      return NextResponse.json(
        { error: `รหัสโค้ด "${cleanCode}" มีอยู่ในระบบแล้ว` },
        { status: 400 }
      );
    }

    const newCoupon = await prisma.coupon.create({
      data: {
        code: cleanCode,
        type: type || "FIXED",
        value: Number(value),
        minPurchase: Number(minPurchase) || 0,
        maxUses: maxUses ? Number(maxUses) : null,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      },
    });

    return NextResponse.json({
      success: true,
      message: "สร้างโค้ดส่วนลดใหม่สำเร็จ",
      coupon: newCoupon,
    });
  } catch (error: any) {
    console.error("Create Coupon Error:", error);
    return NextResponse.json(
      { error: error?.message || "ไม่สามารถสร้างโค้ดส่วนลดได้" },
      { status: 500 }
    );
  }
}
