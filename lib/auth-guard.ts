import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function requireAuth() {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      session: null,
      user: null,
      errorResponse: NextResponse.json(
        { error: "กรุณาเข้าสู่ระบบก่อนดำเนินการ" },
        { status: 401 }
      ),
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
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

  if (!user) {
    return {
      session: null,
      user: null,
      errorResponse: NextResponse.json(
        { error: "ไม่พบบัญชีผู้ใช้งานในระบบ" },
        { status: 401 }
      ),
    };
  }

  return { session, user, errorResponse: null };
}

export async function requireAdmin() {
  const { session, user, errorResponse } = await requireAuth();
  if (errorResponse || !user) {
    return { session: null, user: null, errorResponse };
  }

  if (user.role !== "ADMIN") {
    return {
      session: null,
      user: null,
      errorResponse: NextResponse.json(
        { error: "ไม่มีสิทธิ์เข้าถึงส่วนผู้ดูแลระบบ" },
        { status: 403 }
      ),
    };
  }

  return { session, user, errorResponse: null };
}
