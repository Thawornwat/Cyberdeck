import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`coupon:${ip}`, 20, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `ลองใช้โค้ดบ่อยเกินไป กรุณารอ ${rate.retryAfterSec} วินาที`,
        },
        { status: 429 }
      );
    }

    const payload = await request.json().catch(() => null);
    if (!payload || typeof payload !== "object") {
      return NextResponse.json(
        { success: false, message: "ข้อมูลไม่ถูกต้อง" },
        { status: 400 }
      );
    }
    const { code, amount } = payload;
    const upperCode = String(code || "").trim().toUpperCase();

    if (!upperCode) {
      return NextResponse.json(
        { success: false, message: "กรุณากรอกรหัสโค้ดส่วนลด" },
        { status: 400 }
      );
    }

    const coupon = await prisma.coupon.findUnique({
      where: { code: upperCode },
    });

    if (!coupon || !coupon.isActive) {
      return NextResponse.json(
        { success: false, message: "โค้ดส่วนลดไม่ถูกต้อง หรือถูกปิดการใช้งานแล้ว" },
        { status: 400 }
      );
    }

    // Check expiration
    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
      return NextResponse.json(
        { success: false, message: "โค้ดส่วนลดนี้หมดอายุแล้ว" },
        { status: 400 }
      );
    }

    // Check max uses
    if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) {
      return NextResponse.json(
        { success: false, message: "โค้ดส่วนลดนี้ถูกใช้ครบตามจำนวนจำกัดแล้ว" },
        { status: 400 }
      );
    }

    const orderAmount = Number(amount);
    if (!Number.isFinite(orderAmount) || orderAmount <= 0) {
      return NextResponse.json(
        { success: false, message: "ยอดสั่งซื้อไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    // Check minPurchase
    if (coupon.minPurchase > 0 && orderAmount < coupon.minPurchase) {
      return NextResponse.json(
        {
          success: false,
          message: `โค้ดนี้ใช้ได้เมื่อมียอดสั่งซื้อขั้นต่ำ ฿${coupon.minPurchase.toLocaleString()} ขึ้นไป`,
        },
        { status: 400 }
      );
    }

    let discount = 0;
    if (coupon.type === "PERCENT") {
      discount = Math.round((orderAmount * Math.max(0, coupon.value)) / 100);
    } else {
      discount = Math.max(0, coupon.value);
    }

    // Discount cannot exceed order amount or be negative
    discount = Math.max(0, Math.min(discount, orderAmount));

    const message =
      coupon.type === "PERCENT"
        ? `ใช้โค้ดลด ${coupon.value}% (-฿${discount.toLocaleString()}) สำเร็จ!`
        : `ใช้โค้ดลด ฿${discount.toLocaleString()} สำเร็จ!`;

    return NextResponse.json({
      success: true,
      code: coupon.code,
      discount,
      type: coupon.type,
      value: coupon.value,
      message,
    });
  } catch (error) {
    console.error("Validate coupon error:", error);
    return NextResponse.json(
      { success: false, message: "เกิดข้อผิดพลาดในการตรวจสอบโค้ดส่วนลด" },
      { status: 500 }
    );
  }
}
