import { NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`reset:${ip}`, 10, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `ลองบ่อยเกินไป กรุณารอ ${rate.retryAfterSec} วินาที` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const email = String(body?.email || "").toLowerCase().trim();
    const rawToken = String(body?.token || "").trim();
    const newPassword = String(body?.newPassword || "");

    if (!email || !rawToken || !newPassword) {
      return NextResponse.json(
        { error: "ข้อมูลสำหรับรีเซ็ตรหัสผ่านไม่ครบถ้วน" },
        { status: 400 }
      );
    }

    if (newPassword.length < 6 || newPassword.length > 100) {
      return NextResponse.json(
        { error: "รหัสผ่านใหม่ต้องมีความยาวระหว่าง 6–100 ตัวอักษร" },
        { status: 400 }
      );
    }

    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const identifier = `reset:${email}`;

    const record = await prisma.verificationToken.findUnique({
      where: {
        identifier_token: {
          identifier,
          token: tokenHash,
        },
      },
    });

    if (!record || record.expires <= new Date()) {
      return NextResponse.json(
        { error: "ลิงก์รีเซ็ตรหัสผ่านไม่ถูกต้องหรือหมดอายุแล้ว กรุณาขอใหม่อีกครั้ง" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: "ไม่พบบัญชีผู้ใช้งานนี้ในระบบ" },
        { status: 404 }
      );
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { password: hashedPassword },
      }),
      prisma.verificationToken.deleteMany({
        where: { identifier },
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: "เปลี่ยนรหัสผ่านสำเร็จ สามารถเข้าสู่ระบบด้วยรหัสผ่านใหม่ได้ทันที",
    });
  } catch (error) {
    console.error("Reset Password Error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการเปลี่ยนรหัสผ่าน" },
      { status: 500 }
    );
  }
}
