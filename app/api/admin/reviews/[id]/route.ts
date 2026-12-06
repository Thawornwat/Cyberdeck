import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    const resolvedParams = await params;
    await prisma.review.delete({
      where: { id: resolvedParams.id },
    });

    return NextResponse.json({
      success: true,
      message: "ลบรีวิวสำเร็จ",
    });
  } catch (error: any) {
    console.error("Delete Review Error:", error);
    return NextResponse.json(
      { error: error?.message || "ไม่สามารถลบรีวิวได้" },
      { status: 500 }
    );
  }
}
