import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth-guard";
import {
  normalizeThaiPhone,
  validateProvinceAndPostal,
  validateRecipientName,
  validateThaiAddress,
  validateThaiPhone,
} from "@/lib/shipping-validator";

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

    if (body.name !== undefined) {
      const cleanName = String(body.name).trim().replace(/\s+/g, " ");
      if (cleanName) {
        const nameErr = validateRecipientName(cleanName);
        if (nameErr) return NextResponse.json({ error: nameErr }, { status: 400 });
        updateData.name = cleanName;
      }
    }

    if (body.phone !== undefined) {
      const rawPhone = String(body.phone).trim();
      if (rawPhone) {
        const phoneErr = validateThaiPhone(rawPhone);
        if (phoneErr) return NextResponse.json({ error: phoneErr }, { status: 400 });
        updateData.phone = normalizeThaiPhone(rawPhone);
      } else {
        updateData.phone = null;
      }
    }

    if (body.defaultAddress !== undefined) {
      const cleanAddr = String(body.defaultAddress).trim().replace(/\s+/g, " ");
      if (cleanAddr) {
        const addrErr = validateThaiAddress(cleanAddr);
        if (addrErr) return NextResponse.json({ error: addrErr }, { status: 400 });
        updateData.defaultAddress = cleanAddr;
      } else {
        updateData.defaultAddress = null;
      }
    }

    const nextProvince =
      body.defaultProvince !== undefined
        ? String(body.defaultProvince).trim()
        : user.defaultProvince || "";
    const nextPostal =
      body.defaultPostalCode !== undefined
        ? String(body.defaultPostalCode).trim()
        : user.defaultPostalCode || "";

    if (nextProvince || nextPostal) {
      const { provinceError, postalError } = validateProvinceAndPostal(nextProvince, nextPostal);
      if (body.defaultProvince !== undefined && provinceError) {
        return NextResponse.json({ error: provinceError }, { status: 400 });
      }
      if (nextPostal && postalError) {
        return NextResponse.json({ error: postalError }, { status: 400 });
      }
    }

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
