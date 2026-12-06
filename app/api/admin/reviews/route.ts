import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    const reviews = await prisma.review.findMany({
      include: {
        user: { select: { name: true, email: true, image: true } },
        product: { select: { name: true, slug: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, reviews });
  } catch (error) {
    console.error("Fetch Admin Reviews Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถดึงข้อมูลรีวิวได้" },
      { status: 500 }
    );
  }
}
