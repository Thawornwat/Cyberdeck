import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireAuth } from "@/lib/auth-guard";
import { isValidSlipUrl } from "@/lib/slip-validator";

const VALID_ORDER_STATUSES = [
  "PENDING",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;
const VALID_PAYMENT_STATUSES = [
  "PENDING",
  "VERIFYING",
  "PAID",
  "REJECTED",
] as const;

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse || !user) return errorResponse!;

    const resolvedParams = await params;
    const orderId = resolvedParams.id;

    const order = await prisma.order.findFirst({
      where: {
        OR: [{ orderNumber: orderId }, { id: orderId }],
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                slug: true,
                stock: true,
                images: { orderBy: { order: "asc" }, take: 1 },
              },
            },
          },
        },
        user: {
          select: { name: true, email: true },
        },
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: "ไม่พบข้อมูลคำสั่งซื้อนี้" },
        { status: 404 }
      );
    }

    if (user.role !== "ADMIN" && order.userId !== user.id) {
      return NextResponse.json(
        { error: "ไม่มีสิทธิ์ดูข้อมูลคำสั่งซื้อนี้" },
        { status: 403 }
      );
    }

    return NextResponse.json({ order });
  } catch (error) {
    console.error("Get Order Error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการดึงข้อมูลคำสั่งซื้อ" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse || !user) return errorResponse!;

    const resolvedParams = await params;
    const orderId = resolvedParams.id;
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
    }

    const existingOrder = await prisma.order.findFirst({
      where: { OR: [{ id: orderId }, { orderNumber: orderId }] },
      include: { items: true },
    });

    if (!existingOrder) {
      return NextResponse.json(
        { error: "ไม่พบคำสั่งซื้อ" },
        { status: 404 }
      );
    }

    // Non-admin owners can only attach/update their payment slip while unpaid
    if (user.role !== "ADMIN") {
      if (existingOrder.userId !== user.id) {
        return NextResponse.json({ error: "ไม่มีสิทธิ์แก้ไขคำสั่งซื้อนี้" }, { status: 403 });
      }
      if (
        !body.paymentSlipUrl ||
        !isValidSlipUrl(body.paymentSlipUrl) ||
        existingOrder.paymentStatus === "PAID" ||
        existingOrder.orderStatus === "CANCELLED"
      ) {
        return NextResponse.json(
          { error: "ไม่สามารถอัปเดตสลิปในคำสั่งซื้อนี้ได้" },
          { status: 403 }
        );
      }

      const updatedOrder = await prisma.order.update({
        where: { id: existingOrder.id },
        data: {
          paymentSlipUrl: String(body.paymentSlipUrl),
          paymentStatus: "VERIFYING",
        },
      });

      return NextResponse.json({
        success: true,
        message: "อัปโหลดสลิปโอนเงินสำเร็จ รอแอดมินตรวจสอบ",
        order: updatedOrder,
      });
    }

    // Admin update
    const {
      orderStatus,
      paymentStatus,
      shippingAddress,
      note,
      trackingNumber,
      courier,
    } = body;

    if (
      orderStatus !== undefined &&
      !VALID_ORDER_STATUSES.includes(orderStatus)
    ) {
      return NextResponse.json(
        { error: "สถานะคำสั่งซื้อไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    if (
      paymentStatus !== undefined &&
      !VALID_PAYMENT_STATUSES.includes(paymentStatus)
    ) {
      return NextResponse.json(
        { error: "สถานะการชำระเงินไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const data: Record<string, any> = {};
    if (orderStatus !== undefined) data.orderStatus = orderStatus;
    if (paymentStatus !== undefined) data.paymentStatus = paymentStatus;
    if (shippingAddress !== undefined)
      data.shippingAddress = String(shippingAddress).trim().slice(0, 500);
    if (note !== undefined)
      data.note = note ? String(note).trim().slice(0, 500) : null;
    if (trackingNumber !== undefined)
      data.trackingNumber = trackingNumber ? String(trackingNumber).trim().slice(0, 100) || null : null;
    if (courier !== undefined)
      data.courier = courier ? String(courier).trim().slice(0, 100) || null : null;

    const updatedOrder = await prisma.$transaction(async (tx) => {
      const order = await tx.order.update({
        where: { id: existingOrder.id },
        data,
      });

      // Restore stock if admin transitions a non-cancelled order to CANCELLED
      if (
        existingOrder.orderStatus !== "CANCELLED" &&
        orderStatus === "CANCELLED"
      ) {
        for (const item of existingOrder.items) {
          await tx.product.updateMany({
            where: { id: item.productId },
            data: {
              stock: { increment: item.quantity },
            },
          });
          await tx.product.updateMany({
            where: {
              id: item.productId,
              sold: { gte: item.quantity },
            },
            data: {
              sold: { decrement: item.quantity },
            },
          });
        }
      }

      // Re-reserve stock if admin transitions a CANCELLED order back to active
      if (
        existingOrder.orderStatus === "CANCELLED" &&
        orderStatus !== undefined &&
        orderStatus !== "CANCELLED"
      ) {
        for (const item of existingOrder.items) {
          const dec = await tx.product.updateMany({
            where: {
              id: item.productId,
              stock: { gte: item.quantity },
            },
            data: {
              stock: { decrement: item.quantity },
              sold: { increment: item.quantity },
            },
          });
          if (dec.count === 0) {
            throw new Error(`INSUFFICIENT_STOCK:${item.name}`);
          }
        }
      }

      return order;
    });

    return NextResponse.json({
      success: true,
      message: "อัปเดตข้อมูลคำสั่งซื้อสำเร็จ",
      order: updatedOrder,
    });
  } catch (error: any) {
    if (String(error?.message || "").startsWith("INSUFFICIENT_STOCK:")) {
      const name = error.message.split(":")[1];
      return NextResponse.json(
        { error: `สต็อกสินค้า "${name}" ไม่เพียงพอสำหรับเปิดออเดอร์นี้ใหม่` },
        { status: 400 }
      );
    }
    console.error("Update Order Status Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถอัปเดตข้อมูลคำสั่งซื้อได้" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    const resolvedParams = await params;
    const orderId = resolvedParams.id;

    const existing = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "ไม่พบคำสั่งซื้อ" }, { status: 404 });
    }

    await prisma.$transaction([
      prisma.orderItem.deleteMany({
        where: { orderId },
      }),
      prisma.order.delete({
        where: { id: orderId },
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: "ลบคำสั่งซื้อสำเร็จ",
    });
  } catch (error: any) {
    console.error("Delete Order Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถลบคำสั่งซื้อได้" },
      { status: 500 }
    );
  }
}
