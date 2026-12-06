import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-guard";
import { isSafeImageUrl, parseSaleEndsAt } from "@/lib/product-helpers";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    const resolvedParams = await params;
    const productId = resolvedParams.id;
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
    }

    const existingProduct = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, price: true },
    });
    if (!existingProduct) {
      return NextResponse.json({ error: "ไม่พบสินค้าที่ต้องการแก้ไข" }, { status: 404 });
    }

    const nextPrice =
      body.price !== undefined ? Number(body.price) : Number(existingProduct.price);
    if (!Number.isFinite(nextPrice) || nextPrice <= 0) {
      return NextResponse.json({ error: "ราคาสินค้าต้องมากกว่า 0" }, { status: 400 });
    }

    const nextSalePrice =
      body.salePrice !== undefined
        ? body.salePrice !== null && body.salePrice !== ""
          ? Number(body.salePrice)
          : null
        : undefined;
    if (
      nextSalePrice !== undefined &&
      nextSalePrice !== null &&
      (!Number.isFinite(nextSalePrice) || nextSalePrice <= 0 || nextSalePrice >= nextPrice)
    ) {
      return NextResponse.json(
        { error: "ราคาลดพิเศษต้องมากกว่า 0 และน้อยกว่าราคาปกติ" },
        { status: 400 }
      );
    }

    const updateData: Record<string, any> = {};
    if (body.name !== undefined) updateData.name = String(body.name).trim();
    if (body.brand !== undefined) updateData.brand = String(body.brand).trim();
    if (body.model !== undefined) updateData.model = String(body.model).trim();
    if (body.description !== undefined) updateData.description = String(body.description).trim();
    if (body.price !== undefined) updateData.price = nextPrice;
    if (nextSalePrice !== undefined) updateData.salePrice = nextSalePrice;
    if (body.saleEndsAt !== undefined)
      updateData.saleEndsAt = body.salePrice === "" || body.salePrice === null
        ? null
        : parseSaleEndsAt(body.saleEndsAt);
    if (body.stock !== undefined)
      updateData.stock = Math.max(0, Math.floor(Number(body.stock) || 0));
    if (body.featured !== undefined) updateData.featured = Boolean(body.featured);
    if (body.isActive !== undefined) updateData.isActive = Boolean(body.isActive);
    if (body.cpu !== undefined) updateData.cpu = body.cpu || null;
    if (body.gpu !== undefined) updateData.gpu = body.gpu || null;
    if (body.ram !== undefined) updateData.ram = body.ram || null;
    if (body.storage !== undefined) updateData.storage = body.storage || null;
    if (body.display !== undefined) updateData.display = body.display || null;
    if (body.battery !== undefined) updateData.battery = body.battery || null;
    if (body.weight !== undefined) updateData.weight = body.weight || null;
    if (body.os !== undefined) updateData.os = body.os || null;
    if (body.connectivity !== undefined) updateData.connectivity = body.connectivity || null;
    if (body.perfGaming !== undefined) updateData.perfGaming = Number(body.perfGaming) || 0;
    if (body.perfCooling !== undefined) updateData.perfCooling = Number(body.perfCooling) || 0;
    if (body.perfBattery !== undefined) updateData.perfBattery = Number(body.perfBattery) || 0;
    if (body.perfPortable !== undefined) updateData.perfPortable = Number(body.perfPortable) || 0;
    if (body.perfValue !== undefined) updateData.perfValue = Number(body.perfValue) || 0;

    if (body.categorySlug) {
      const cat = await prisma.category.findFirst({
        where: { slug: body.categorySlug },
      });
      if (cat) updateData.categoryId = cat.id;
    }

    if (Array.isArray(body.images)) {
      const cleanUrls = body.images
        .map((u: unknown) => String(u || "").trim())
        .filter(isSafeImageUrl);
      await prisma.productImage.deleteMany({ where: { productId } });
      if (cleanUrls.length > 0) {
        await prisma.productImage.createMany({
          data: cleanUrls.map((url: string, idx: number) => ({
            productId,
            url,
            alt: `${body.name || "Product"} ภาพที่ ${idx + 1}`,
            isPrimary: idx === 0,
            order: idx,
          })),
        });
      }
    } else if (body.imageUrl && isSafeImageUrl(body.imageUrl)) {
      const existingImg = await prisma.productImage.findFirst({
        where: { productId },
        orderBy: { order: "asc" },
      });
      if (existingImg) {
        await prisma.productImage.update({
          where: { id: existingImg.id },
          data: { url: body.imageUrl },
        });
      } else {
        await prisma.productImage.create({
          data: {
            productId,
            url: body.imageUrl,
            isPrimary: true,
            order: 0,
          },
        });
      }
    }

    const updatedProduct = await prisma.product.update({
      where: { id: productId },
      data: updateData,
      include: {
        images: { orderBy: { order: "asc" } },
        category: true,
      },
    });

    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath(`/products/${updatedProduct.slug}`);

    return NextResponse.json({
      success: true,
      message: "แก้ไขข้อมูลสินค้าสำเร็จ",
      product: updatedProduct,
    });
  } catch (error) {
    console.error("Update Product Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถอัปเดตข้อมูลสินค้าได้" },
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
    const productId = resolvedParams.id;

    const existing = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "ไม่พบสินค้าที่ต้องการลบ" }, { status: 404 });
    }

    await prisma.$transaction([
      prisma.cartItem.deleteMany({ where: { productId } }),
      prisma.orderItem.deleteMany({ where: { productId } }),
      prisma.productImage.deleteMany({ where: { productId } }),
      prisma.productTag.deleteMany({ where: { productId } }),
      prisma.review.deleteMany({ where: { productId } }),
      prisma.product.delete({ where: { id: productId } }),
    ]);

    revalidatePath("/");
    revalidatePath("/products");

    return NextResponse.json({
      success: true,
      message: "ลบสินค้าสำเร็จ",
    });
  } catch (error) {
    console.error("Delete Product Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถลบสินค้าได้" },
      { status: 500 }
    );
  }
}
