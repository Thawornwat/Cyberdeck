import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-guard";
import {
  buildSafeSlug,
  isSafeImageUrl,
  parseSaleEndsAt,
} from "@/lib/product-helpers";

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

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
    }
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

    const numPrice = Number(price);
    const numSalePrice = salePrice !== undefined && salePrice !== "" && salePrice !== null
      ? Number(salePrice)
      : null;
    const numStock = Math.max(0, Math.floor(Number(stock ?? 10) || 0));

    if (!name || !brand || !Number.isFinite(numPrice) || numPrice <= 0) {
      return NextResponse.json(
        { error: "กรุณากรอกข้อมูลที่จำเป็นให้ถูกต้อง (ชื่อ, แบรนด์, ราคา > 0)" },
        { status: 400 }
      );
    }

    if (
      numSalePrice !== null &&
      (!Number.isFinite(numSalePrice) || numSalePrice <= 0 || numSalePrice >= numPrice)
    ) {
      return NextResponse.json(
        { error: "ราคาลดพิเศษต้องมากกว่า 0 และน้อยกว่าราคาปกติ" },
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

    const baseSlug = buildSafeSlug(slug?.trim() || `${brand}-${name}`, "product");
    const generatedSlug = slug?.trim()
      ? baseSlug
      : `${baseSlug}-${Date.now().toString().slice(-4)}`;

    const safeImages: string[] = Array.isArray(images)
      ? images.map((u: unknown) => String(u || "").trim()).filter(isSafeImageUrl)
      : [];
    const fallbackSingle = isSafeImageUrl(imageUrl) ? [String(imageUrl).trim()] : [];
    const imageList: string[] =
      safeImages.length > 0
        ? safeImages
        : fallbackSingle.length > 0
        ? fallbackSingle
        : ["/logo.png"];

    const newProduct = await prisma.product.create({
      data: {
        slug: generatedSlug,
        name: name.trim(),
        brand: brand.trim(),
        model: model?.trim() || "Standard Edition",
        description: description?.trim() || `${name} เครื่องเล่นเกมพกพาคุณภาพสูง`,
        price: numPrice,
        salePrice: numSalePrice,
        saleEndsAt: numSalePrice ? parseSaleEndsAt(saleEndsAt) : null,
        stock: numStock,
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
  } catch (error) {
    console.error("Create Product Error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการเพิ่มสินค้า" },
      { status: 500 }
    );
  }
}
