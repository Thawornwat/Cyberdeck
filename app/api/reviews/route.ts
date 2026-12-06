import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth-guard";

// GET /api/reviews?productId=xxx
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get("productId");

    if (!productId) {
      return NextResponse.json(
        { error: "กรุณาระบุ productId" },
        { status: 400 }
      );
    }

    const reviews = await prisma.review.findMany({
      where: { productId },
      include: {
        user: {
          select: { name: true, image: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0);
    const avgRating = reviews.length > 0 ? totalRating / reviews.length : 0;

    return NextResponse.json({
      reviews,
      averageRating: Math.round(avgRating * 10) / 10,
      totalReviews: reviews.length,
    });
  } catch (error) {
    console.error("Fetch Reviews Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถดึงข้อมูลรีวิวได้" },
      { status: 500 }
    );
  }
}

// POST /api/reviews
export async function POST(req: Request) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse || !user) {
      return NextResponse.json(
        { error: "กรุณาเข้าสู่ระบบก่อนเขียนรีวิว" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { productId, rating, title, body: reviewBody } = body;

    const cleanBody = typeof reviewBody === "string" ? reviewBody.trim() : "";
    const cleanTitle = typeof title === "string" ? title.trim().slice(0, 120) : null;
    const numRating = Number(rating);

    if (!productId || !cleanBody || !Number.isInteger(numRating)) {
      return NextResponse.json(
        { error: "กรุณากรอกข้อมูลรีวิวให้ครบถ้วน" },
        { status: 400 }
      );
    }

    if (cleanBody.length > 2000) {
      return NextResponse.json(
        { error: "ข้อความรีวิวต้องไม่เกิน 2,000 ตัวอักษร" },
        { status: 400 }
      );
    }

    if (numRating < 1 || numRating > 5) {
      return NextResponse.json(
        { error: "คะแนนต้องอยู่ระหว่าง 1-5" },
        { status: 400 }
      );
    }

    const productExists = await prisma.product.findFirst({
      where: { id: String(productId), isActive: true },
      select: { id: true },
    });

    if (!productExists) {
      return NextResponse.json(
        { error: "ไม่พบสินค้าที่ต้องการรีวิว" },
        { status: 404 }
      );
    }

    const existingReview = await prisma.review.findUnique({
      where: {
        userId_productId: {
          userId: user.id,
          productId: productExists.id,
        },
      },
    });

    if (existingReview) {
      const updatedReview = await prisma.review.update({
        where: { id: existingReview.id },
        data: {
          rating: numRating,
          title: cleanTitle || null,
          body: cleanBody,
        },
        include: {
          user: {
            select: { name: true, image: true },
          },
        },
      });

      return NextResponse.json({
        success: true,
        message: "อัปเดตรีวิวสำเร็จ",
        review: updatedReview,
      });
    }

    const review = await prisma.review.create({
      data: {
        userId: user.id,
        productId: productExists.id,
        rating: numRating,
        title: cleanTitle || null,
        body: cleanBody,
      },
      include: {
        user: {
          select: { name: true, image: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: "เขียนรีวิวสำเร็จ ขอบคุณสำหรับความคิดเห็นของคุณ!",
      review,
    });
  } catch (error) {
    console.error("Create Review Error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการบันทึกรีวิว" },
      { status: 500 }
    );
  }
}
