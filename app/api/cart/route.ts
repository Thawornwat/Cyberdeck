import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth-guard";
import { resolveEffectivePricing } from "@/lib/product-helpers";

export const dynamic = "force-dynamic";

async function getFormattedUserCart(userId: string) {
  const rows = await prisma.cartItem.findMany({
    where: { userId },
    include: {
      product: {
        include: {
          images: { orderBy: { order: "asc" }, take: 1 },
        },
      },
    },
    orderBy: { id: "asc" },
  });

  return rows
    .filter((r) => r.product && r.product.isActive)
    .map((r) => {
      const p = r.product;
      const { sellingPrice: unitPrice, originalPrice } = resolveEffectivePricing(
        p.price,
        p.salePrice,
        p.saleEndsAt
      );

      return {
        id: r.id,
        productId: p.id,
        name: p.name,
        slug: p.slug,
        price: unitPrice,
        originalPrice,
        image: p.images?.[0]?.url || "/logo.png",
        storageOption: p.storage || undefined,
        quantity: p.stock > 0 ? Math.min(r.quantity, p.stock) : 0,
        stock: p.stock,
      };
    })
    .filter((item) => item.stock > 0 && item.quantity > 0);
}

export async function GET() {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse || !user) return errorResponse!;

    if (user.role === "ADMIN") {
      return NextResponse.json({ success: true, items: [] });
    }

    const items = await getFormattedUserCart(user.id);
    return NextResponse.json({ success: true, items });
  } catch (error) {
    console.error("Fetch Cart Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถดึงข้อมูลตะกร้าสินค้าได้" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse || !user) return errorResponse!;

    if (user.role === "ADMIN") {
      return NextResponse.json(
        { error: "บัญชีผู้ดูแลระบบ (ADMIN) สามารถดูหน้าเว็บได้อย่างเดียว ไม่สามารถสั่งซื้อสินค้าได้" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const productId = String(body.productId || "").trim();
    const addQty = Math.min(99, Math.max(1, Math.floor(Number(body.quantity) || 1)));

    if (!productId) {
      return NextResponse.json({ error: "กรุณาระบุสินค้า" }, { status: 400 });
    }

    const product = await prisma.product.findFirst({
      where: {
        isActive: true,
        OR: [{ id: productId }, { slug: productId }],
      },
    });

    if (!product) {
      return NextResponse.json({ error: "ไม่พบสินค้านี้ในระบบ" }, { status: 404 });
    }

    if (product.stock <= 0) {
      return NextResponse.json({ error: "สินค้านี้หมดสต็อกชั่วคราว" }, { status: 400 });
    }

    const existing = await prisma.cartItem.findUnique({
      where: {
        userId_productId: {
          userId: user.id,
          productId: product.id,
        },
      },
    });

    const nextQty = Math.min((existing?.quantity || 0) + addQty, product.stock);

    await prisma.cartItem.upsert({
      where: {
        userId_productId: {
          userId: user.id,
          productId: product.id,
        },
      },
      update: { quantity: nextQty },
      create: {
        userId: user.id,
        productId: product.id,
        quantity: nextQty,
      },
    });

    const items = await getFormattedUserCart(user.id);
    return NextResponse.json({ success: true, items });
  } catch (error) {
    console.error("Add Cart Item Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถเพิ่มสินค้าลงตะกร้าได้" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse || !user) return errorResponse!;

    if (user.role === "ADMIN") {
      return NextResponse.json(
        { error: "บัญชีผู้ดูแลระบบ (ADMIN) สามารถดูหน้าเว็บได้อย่างเดียว ไม่สามารถแก้ไขตะกร้าสินค้าได้" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const productId = String(body.productId || "").trim();
    const quantity = Math.floor(Number(body.quantity) || 0);

    if (!productId) {
      return NextResponse.json({ error: "กรุณาระบุสินค้า" }, { status: 400 });
    }

    if (quantity <= 0) {
      await prisma.cartItem.deleteMany({
        where: { userId: user.id, productId },
      });
    } else {
      const product = await prisma.product.findUnique({
        where: { id: productId },
        select: { stock: true, isActive: true },
      });

      if (!product || !product.isActive || product.stock <= 0) {
        await prisma.cartItem.deleteMany({
          where: { userId: user.id, productId },
        });
      } else {
        const clamped = Math.min(quantity, product.stock);
        await prisma.cartItem.updateMany({
          where: { userId: user.id, productId },
          data: { quantity: clamped },
        });
      }
    }

    const items = await getFormattedUserCart(user.id);
    return NextResponse.json({ success: true, items });
  } catch (error) {
    console.error("Update Cart Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถอัปเดตตะกร้าสินค้าได้" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse || !user) return errorResponse!;

    const { searchParams } = new URL(req.url);
    const productId = searchParams.get("productId");

    if (productId) {
      await prisma.cartItem.deleteMany({
        where: { userId: user.id, productId },
      });
    } else {
      await prisma.cartItem.deleteMany({
        where: { userId: user.id },
      });
    }

    const items = await getFormattedUserCart(user.id);
    return NextResponse.json({ success: true, items });
  } catch (error) {
    console.error("Delete Cart Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถลบสินค้าจากตะกร้าได้" },
      { status: 500 }
    );
  }
}
