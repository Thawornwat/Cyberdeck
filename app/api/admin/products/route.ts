import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-guard";
import { parseSaleEndsAt } from "@/lib/product-helpers";

export async function GET() {
  try {
    const { errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    const products = await prisma.product.findMany({
      include: {
        images: { orderBy: { order: "asc" } },
        category: true,
        reviews: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ products });
  } catch (error) {
    console.error("Fetch Admin Products Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถดึงข้อมูลสินค้าได้" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const { errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    const body = await req.json();
    const {
      name,
      slug,
      brand,
      model,
      description,
      price,
      salePrice,
      saleEndsAt,
      stock,
      imageUrl,
      images,
      categorySlug,
      cpu,
      gpu,
      ram,
      storage,
      display,
      battery,
      weight,
      os,
      connectivity,
      featured,
      isActive,
      perfGaming,
      perfCooling,
      perfBattery,
      perfPortable,
      perfValue,
    } = body;

    if (!name || !brand || price === undefined || price === "") {
      return NextResponse.json(
        { error: "กรุณากรอกข้อมูลที่จำเป็น (ชื่อ, แบรนด์, ราคา)" },
        { status: 400 }
      );
    }

    const targetCatSlug = categorySlug === "accessories" ? "accessories" : "handheld";
    let category = await prisma.category.findFirst({
      where: { slug: targetCatSlug },
    });

    if (!category) {
      category = await prisma.category.create({
        data: {
          name: targetCatSlug === "accessories" ? "อุปกรณ์เสริม" : "Handheld Gaming",
          slug: targetCatSlug,
          icon: targetCatSlug === "accessories" ? "cable" : "gamepad-2",
        },
      });
    }

    const generatedSlug =
      slug?.trim() ||
      `${brand}-${name}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") + `-${Date.now().toString().slice(-4)}`;

    const imageList: string[] = Array.isArray(images) && images.length > 0
      ? images.map((u: string) => String(u).trim()).filter(Boolean)
      : imageUrl?.trim()
      ? [imageUrl.trim()]
      : ["/logo.png"];

    const newProduct = await prisma.product.create({
      data: {
        slug: generatedSlug,
        name: name.trim(),
        brand: brand.trim(),
        model: model?.trim() || "Standard Edition",
        description: description?.trim() || `${name} เครื่องเล่นเกมพกพาคุณภาพสูง`,
        price: Number(price),
        salePrice: salePrice ? Number(salePrice) : null,
        saleEndsAt: salePrice ? parseSaleEndsAt(saleEndsAt) : null,
        stock: Number(stock ?? 10),
        categoryId: category.id,
        featured: Boolean(featured),
        isActive: isActive !== undefined ? Boolean(isActive) : true,
        cpu: cpu?.trim() || null,
        gpu: gpu?.trim() || null,
        ram: ram?.trim() || null,
        storage: storage?.trim() || null,
        display: display?.trim() || null,
        battery: battery?.trim() || null,
        weight: weight?.trim() || null,
        os: os?.trim() || "Windows 11 Home",
        connectivity: connectivity?.trim() || null,
        perfGaming: perfGaming !== undefined && perfGaming !== "" ? Number(perfGaming) : 75,
        perfCooling: perfCooling !== undefined && perfCooling !== "" ? Number(perfCooling) : 75,
        perfBattery: perfBattery !== undefined && perfBattery !== "" ? Number(perfBattery) : 75,
        perfPortable: perfPortable !== undefined && perfPortable !== "" ? Number(perfPortable) : 75,
        perfValue: perfValue !== undefined && perfValue !== "" ? Number(perfValue) : 75,
        images: {
          create: imageList.map((url, idx) => ({
            url,
            alt: `${name} ภาพที่ ${idx + 1}`,
            isPrimary: idx === 0,
            order: idx,
          })),
        },
      },
      include: {
        images: { orderBy: { order: "asc" } },
        category: true,
      },
    });

    revalidatePath("/");
    revalidatePath("/products");

    return NextResponse.json({
      success: true,
      message: "เพิ่มสินค้าใหม่สำเร็จ",
      product: newProduct,
    });
  } catch (error: any) {
    console.error("Create Product Error:", error);
    return NextResponse.json(
      { error: error?.message || "เกิดข้อผิดพลาดในการเพิ่มสินค้า" },
      { status: 500 }
    );
  }
}
