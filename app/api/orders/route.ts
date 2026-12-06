import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth-guard";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isValidSlipUrl } from "@/lib/slip-validator";

export async function POST(req: Request) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse || !user) return errorResponse!;

    const ip = getClientIp(req);
    const rate = checkRateLimit(`order:${user.id}:${ip}`, 10, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `ทำรายการสั่งซื้อถี่เกินไป กรุณารอ ${rate.retryAfterSec} วินาที` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { items, customer, paymentMethod, paymentSlipUrl, couponCode, note, saveAddress } =
      body;

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "ไม่มีสินค้าในรายการสั่งซื้อ" },
        { status: 400 }
      );
    }

    if (
      !customer?.name?.trim() ||
      !customer?.phone?.trim() ||
      !customer?.address?.trim() ||
      !customer?.postalCode?.trim()
    ) {
      return NextResponse.json(
        { error: "กรุณาระบุข้อมูลผู้รับและที่อยู่จัดส่งให้ครบถ้วน" },
        { status: 400 }
      );
    }

    const method = paymentMethod === "promptpay" ? "promptpay" : "promptpay";

    if (
      method === "promptpay" &&
      (!paymentSlipUrl || !isValidSlipUrl(paymentSlipUrl))
    ) {
      return NextResponse.json(
        { error: "กรุณาอัปโหลดรูปสลิปโอนเงิน PromptPay ที่ถูกต้องก่อนยืนยันคำสั่งซื้อ" },
        { status: 400 }
      );
    }

    // Aggregate quantities per productId and calculate authoritative prices on server
    const qtyByLookup = new Map<string, { qty: number; rawName: string }>();
    for (const rawItem of items) {
      const qty = Math.min(99, Math.max(1, Math.floor(Number(rawItem.quantity) || 1)));
      const lookupId = String(rawItem.productId || rawItem.id || "").trim();
      if (!lookupId) {
        return NextResponse.json({ error: "ข้อมูลสินค้าไม่ถูกต้อง" }, { status: 400 });
      }
      const prev = qtyByLookup.get(lookupId);
      qtyByLookup.set(lookupId, {
        qty: Math.min(99, (prev?.qty || 0) + qty),
        rawName: String(rawItem.name || lookupId),
      });
    }

    const verifiedItems: Array<{
      productId: string;
      name: string;
      price: number;
      quantity: number;
    }> = [];

    for (const [lookupId, info] of qtyByLookup.entries()) {
      const qty = info.qty;
      const dbProduct = await prisma.product.findFirst({
        where: {
          isActive: true,
          OR: [{ id: lookupId }, { slug: lookupId }],
        },
      });

      if (!dbProduct) {
        return NextResponse.json(
          { error: `ไม่พบสินค้า "${info.rawName}" ในระบบ` },
          { status: 404 }
        );
      }

      if (dbProduct.stock < qty) {
        return NextResponse.json(
          {
            error:
              dbProduct.stock <= 0
                ? `สินค้า "${dbProduct.name}" หมดสต็อกแล้ว`
                : `สินค้า "${dbProduct.name}" เหลือเพียง ${dbProduct.stock} ชิ้น`,
          },
          { status: 400 }
        );
      }

      const hasDiscount =
        dbProduct.salePrice !== null &&
        dbProduct.salePrice > 0 &&
        dbProduct.salePrice < dbProduct.price;
      const unitPrice = hasDiscount ? Number(dbProduct.salePrice) : Number(dbProduct.price);

      verifiedItems.push({
        productId: dbProduct.id,
        name: dbProduct.name,
        price: unitPrice,
        quantity: qty,
      });
    }

    const subtotal = verifiedItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    // Server-side coupon validation
    let discountAmount = 0;
    let appliedCouponCode: string | null = null;

    if (couponCode && String(couponCode).trim()) {
      const upperCode = String(couponCode).trim().toUpperCase();
      const coupon = await prisma.coupon.findUnique({
        where: { code: upperCode },
      });

      if (!coupon || !coupon.isActive) {
        return NextResponse.json(
          { error: "โค้ดส่วนลดไม่ถูกต้อง หรือถูกปิดการใช้งานแล้ว" },
          { status: 400 }
        );
      }
      if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
        return NextResponse.json({ error: "โค้ดส่วนลดนี้หมดอายุแล้ว" }, { status: 400 });
      }
      if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
        return NextResponse.json(
          { error: "โค้ดส่วนลดนี้ถูกใช้ครบจำนวนสิทธิ์แล้ว" },
          { status: 400 }
        );
      }
      if (coupon.minPurchase > 0 && subtotal < coupon.minPurchase) {
        return NextResponse.json(
          {
            error: `โค้ดส่วนลดต้องมียอดสั่งซื้อขั้นต่ำ ฿${coupon.minPurchase.toLocaleString()}`,
          },
          { status: 400 }
        );
      }

      discountAmount =
        coupon.type === "PERCENT"
          ? Math.round((subtotal * coupon.value) / 100)
          : coupon.value;
      discountAmount = Math.min(discountAmount, subtotal);
      appliedCouponCode = coupon.code;
    }

    const shippingFee = subtotal >= 2000 ? 0 : 100;
    const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);

    const orderNumber = `ORD-${Date.now().toString().slice(-6)}-${Math.random()
      .toString(36)
      .slice(2, 5)
      .toUpperCase()}`;
    const fullShippingAddress = `${customer.name.trim()} (โทร: ${customer.phone.trim()})\n${customer.address.trim()} จ.${
      customer.province?.trim() || "กรุงเทพมหานคร"
    } ${customer.postalCode.trim()}`;

    const order = await prisma.$transaction(async (tx) => {
      // Atomic stock decrement with guard against race condition
      for (const item of verifiedItems) {
        const updated = await tx.product.updateMany({
          where: {
            id: item.productId,
            stock: { gte: item.quantity },
          },
          data: {
            stock: { decrement: item.quantity },
            sold: { increment: item.quantity },
          },
        });

        if (updated.count === 0) {
          throw new Error(`INSUFFICIENT_STOCK:${item.name}`);
        }
      }

      if (appliedCouponCode) {
        await tx.coupon.update({
          where: { code: appliedCouponCode },
          data: { usedCount: { increment: 1 } },
        });
      }

      if (saveAddress) {
        await tx.user.update({
          where: { id: user.id },
          data: {
            phone: customer.phone.trim(),
            defaultAddress: customer.address.trim(),
            defaultProvince: customer.province?.trim() || "กรุงเทพมหานคร",
            defaultPostalCode: customer.postalCode.trim(),
          },
        });
      }

      const createdOrder = await tx.order.create({
        data: {
          orderNumber,
          userId: user.id,
          subtotal,
          discountAmount,
          totalAmount,
          paymentMethod: method,
          paymentStatus: paymentSlipUrl ? "VERIFYING" : "PENDING",
          orderStatus: "PENDING",
          paymentSlipUrl: paymentSlipUrl || null,
          couponCode: appliedCouponCode,
          shippingAddress: fullShippingAddress,
          note: note?.trim() || null,
          items: {
            create: verifiedItems,
          },
        },
        include: {
          items: true,
        },
      });

      await tx.cartItem.deleteMany({
        where: { userId: user.id },
      });

      return createdOrder;
    });

    return NextResponse.json({
      success: true,
      message: "สั่งซื้อสินค้าและส่งสลิปเรียบร้อยแล้ว รอแอดมินตรวจสอบ",
      orderNumber: order.orderNumber,
      orderId: order.id,
      totalAmount: order.totalAmount,
    });
  } catch (error: any) {
    if (String(error?.message || "").startsWith("INSUFFICIENT_STOCK:")) {
      const name = error.message.split(":")[1];
      return NextResponse.json(
        { error: `สินค้า "${name}" มีสต็อกไม่เพียงพอ` },
        { status: 400 }
      );
    }
    console.error("Order Creation Error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการสร้างคำสั่งซื้อ กรุณาลองใหม่อีกครั้ง" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse || !user) return errorResponse!;

    const isAdmin = user.role === "ADMIN";

    const orders = await prisma.order.findMany({
      where: isAdmin ? undefined : { userId: user.id },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                slug: true,
                stock: true,
                price: true,
                salePrice: true,
                images: { orderBy: { order: "asc" }, take: 1 },
              },
            },
          },
        },
        user: {
          select: { name: true, email: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ orders });
  } catch (error) {
    console.error("Fetch Orders Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถดึงข้อมูลคำสั่งซื้อได้" },
      { status: 500 }
    );
  }
}
