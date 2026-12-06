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

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
    }
    const { code, type, value, minPurchase, maxUses, isActive, expiresAt } = body;

    const cleanCode = String(code || "").trim().toUpperCase();
    const couponType = type === "PERCENT" ? "PERCENT" : "FIXED";
    const numValue = Number(value);
    const numMinPurchase = Math.max(0, Number(minPurchase) || 0);
    const numMaxUses =
      maxUses !== undefined && maxUses !== null && maxUses !== ""
        ? Math.floor(Number(maxUses))
        : null;

    if (!cleanCode || !Number.isFinite(numValue) || numValue <= 0) {
      return NextResponse.json(
        { error: "กรุณากรอกรหัสโค้ดและมูลค่าส่วนลดที่มากกว่า 0" },
        { status: 400 }
      );
    }
    if (couponType === "PERCENT" && numValue > 100) {
      return NextResponse.json(
        { error: "ส่วนลดแบบเปอร์เซ็นต์ต้องไม่เกิน 100%" },
        { status: 400 }
      );
    }
    if (numMaxUses !== null && (!Number.isFinite(numMaxUses) || numMaxUses <= 0)) {
      return NextResponse.json(
        { error: "จำนวนครั้งที่ใช้ได้ต้องมากกว่า 0" },
        { status: 400 }
      );
    }

    const parsedExpires =
      expiresAt && !Number.isNaN(new Date(expiresAt).getTime())
        ? new Date(expiresAt)
        : null;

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
        type: couponType,
        value: numValue,
        minPurchase: numMinPurchase,
        maxUses: numMaxUses,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
        expiresAt: parsedExpires,
      },
    });

    return NextResponse.json({
      success: true,
      message: "สร้างโค้ดส่วนลดใหม่สำเร็จ",
      coupon: newCoupon,
    });
  } catch (error) {
    console.error("Create Coupon Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถสร้างโค้ดส่วนลดได้" },
      { status: 500 }
    );
  }
}
