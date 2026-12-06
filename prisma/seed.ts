import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Create Categories
  const handheldCat = await prisma.category.upsert({
    where: { slug: "handheld" },
    update: {},
    create: { name: "Handheld Gaming", slug: "handheld", icon: "gamepad-2" },
  });

  const accessoryCat = await prisma.category.upsert({
    where: { slug: "accessories" },
    update: {},
    create: { name: "อุปกรณ์เสริม", slug: "accessories", icon: "cable" },
  });

  // Admin User
  const hashedPassword = await bcrypt.hash("admin123", 10);
  await prisma.user.upsert({
    where: { email: "admin@handheldstore.com" },
    update: {},
    create: {
      email: "admin@handheldstore.com",
      name: "Admin",
      password: hashedPassword,
      role: "ADMIN",
    },
  });

  // Products
  const products = [
    {
      slug: "rog-ally-x",
      name: "ASUS ROG Ally X",
      brand: "ASUS",
      model: "RC72LA",
      description:
        "ROG Ally X คือ Handheld Gaming PC สุดโหดจาก ASUS ด้วย AMD Ryzen Z1 Extreme และ AMD Radeon RDNA 3 กราฟิก แบตเตอรี่ 80Wh ใหญ่ที่สุดในคลาส หน้าจอ 120Hz FHD IPS พร้อม RAM 24GB LPDDR5X ที่เร็วที่สุด",
      price: 35900,
      salePrice: 32900,
      stock: 5,
      categoryId: handheldCat.id,
      featured: true,
      cpu: "AMD Ryzen Z1 Extreme (8C/16T, up to 5.1GHz)",
      gpu: "AMD Radeon 780M RDNA 3 (12 CUs)",
      ram: "24GB LPDDR5X 7500MHz",
      storage: "1TB PCIe Gen4 NVMe SSD",
      display: "7\" FHD IPS 120Hz 500nits",
      battery: "80Wh",
      weight: "678g",
      os: "Windows 11 Home",
      connectivity: "Wi-Fi 6E, Bluetooth 5.3, USB-C 3.2 Gen2 x2",
      perfGaming: 92,
      perfBattery: 75,
      perfPortable: 65,
      perfCooling: 80,
      perfValue: 72,
      images: [
        "https://dlcdnwebimgs.asus.com/gain/c3c77e4e-3ab4-47f0-8e69-00813098a9c1/",
        "https://images.unsplash.com/photo-1625842268584-8f3296236761?w=800",
      ],
    },
    {
      slug: "steam-deck-oled-512",
      name: "Steam Deck OLED 512GB",
      brand: "Valve",
      model: "1030",
      description:
        "Steam Deck OLED รุ่นใหม่ล่าสุดจาก Valve ด้วยหน้าจอ HDR OLED 7.4\" ที่สวยงามน่าตาตื่น แบตเตอรี่ใหม่ 50Wh ชาร์จเร็วขึ้น และ Wi-Fi 6E เพื่อการดาวน์โหลดที่รวดเร็ว",
      price: 24900,
      salePrice: null,
      stock: 8,
      categoryId: handheldCat.id,
      featured: true,
      cpu: "AMD Custom APU 0405 (4C/8T, up to 3.5GHz)",
      gpu: "AMD RDNA 2 (8 CUs, up to 1.6GHz)",
      ram: "16GB LPDDR5",
      storage: "512GB NVMe SSD",
      display: "7.4\" HDR OLED 90Hz",
      battery: "50Wh",
      weight: "640g",
      os: "SteamOS 3.x (รองรับ Windows)",
      connectivity: "Wi-Fi 6E, Bluetooth 5.3, USB-C 3.2 Gen2",
      perfGaming: 78,
      perfBattery: 82,
      perfPortable: 72,
      perfCooling: 75,
      perfValue: 90,
      images: [
        "https://images.unsplash.com/photo-1662547843987-85e82ceeda0c?w=800",
        "https://images.unsplash.com/photo-1633259584604-afdc243122ea?w=800",
      ],
    },
    {
      slug: "legion-go-s",
      name: "Lenovo Legion Go S",
      brand: "Lenovo",
      model: "8APU1",
      description:
        "Legion Go S เครื่องเล่นเกมพกพาจาก Lenovo ด้วยดีไซน์แบบ Detachable Controller ที่ใช้ได้ทั้งแบบพกพาและวางบนโต๊ะ หน้าจอ 8\" WQXGA 144Hz และ 16GB RAM",
      price: 29900,
      salePrice: 27500,
      stock: 3,
      categoryId: handheldCat.id,
      featured: true,
      cpu: "AMD Ryzen Z2 Go (4C/8T, up to 4.3GHz)",
      gpu: "AMD Radeon 890M RDNA 3.5",
      ram: "16GB LPDDR5X",
      storage: "512GB PCIe Gen4 SSD",
      display: "8\" WQXGA 1600p 144Hz",
      battery: "55.5Wh",
      weight: "640g",
      os: "Windows 11 Home",
      connectivity: "Wi-Fi 6E, Bluetooth 5.1, USB4",
      perfGaming: 82,
      perfBattery: 70,
      perfPortable: 60,
      perfCooling: 72,
      perfValue: 78,
      images: [
        "https://images.unsplash.com/photo-1625842268584-8f3296236761?w=800",
        "https://images.unsplash.com/photo-1580327344181-c1163234e5a0?w=800",
      ],
    },
    {
      slug: "rog-ally-z1",
      name: "ASUS ROG Ally (Z1)",
      brand: "ASUS",
      model: "RC71L",
      description:
        "ROG Ally รุ่นมาตรฐาน ด้วย AMD Ryzen Z1 ราคาที่เข้าถึงได้มากขึ้น แต่ยังคงประสิทธิภาพที่ดีเยี่ยมสำหรับการเล่นเกม AAA บน Windows 11",
      price: 22900,
      salePrice: null,
      stock: 7,
      categoryId: handheldCat.id,
      featured: false,
      cpu: "AMD Ryzen Z1 (6C/12T, up to 4.9GHz)",
      gpu: "AMD Radeon 740M RDNA 3 (4 CUs)",
      ram: "16GB LPDDR5 6400MHz",
      storage: "512GB PCIe Gen4 NVMe SSD",
      display: "7\" FHD IPS 120Hz 500nits",
      battery: "40Wh",
      weight: "608g",
      os: "Windows 11 Home",
      connectivity: "Wi-Fi 6E, Bluetooth 5.3, USB-C 3.2 Gen2",
      perfGaming: 68,
      perfBattery: 65,
      perfPortable: 78,
      perfCooling: 72,
      perfValue: 80,
      images: [
        "https://images.unsplash.com/photo-1625842268584-8f3296236761?w=800",
      ],
    },
    {
      slug: "ayaneo-air-1s",
      name: "AYANEO AIR 1S",
      brand: "AYANEO",
      model: "AIR 1S",
      description:
        "AYANEO AIR 1S คือ Handheld PC ที่บางและเบาที่สุด ด้วยดีไซน์ Metal ที่สวยงาม หน้าจอ AMOLED 5.5\" สีสดสวยงาม และ AMD Ryzen 7 7840U ที่ทรงพลัง",
      price: 28900,
      salePrice: null,
      stock: 2,
      categoryId: handheldCat.id,
      featured: false,
      cpu: "AMD Ryzen 7 7840U (8C/16T, up to 5.1GHz)",
      gpu: "AMD Radeon 780M RDNA 3",
      ram: "16GB LPDDR5",
      storage: "512GB PCIe Gen4 SSD",
      display: "5.5\" AMOLED 1080p 60Hz",
      battery: "38Wh",
      weight: "398g",
      os: "Windows 11 Home",
      connectivity: "Wi-Fi 6, Bluetooth 5.2, USB4",
      perfGaming: 80,
      perfBattery: 60,
      perfPortable: 95,
      perfCooling: 65,
      perfValue: 74,
      images: [
        "https://images.unsplash.com/photo-1580327344181-c1163234e5a0?w=800",
      ],
    },
    {
      slug: "onexplayer-2-pro",
      name: "OneXPlayer 2 Pro",
      brand: "OneXPlayer",
      model: "2 Pro",
      description:
        "OneXPlayer 2 Pro สุดยอด Handheld PC หน้าจอใหญ่ 8.4\" 2.5K OLED 144Hz ด้วย Intel Core Ultra 7 165H ประสิทธิภาพสูงกว่า AMD ในบางแอปพลิเคชัน",
      price: 42900,
      salePrice: 39900,
      stock: 1,
      categoryId: handheldCat.id,
      featured: false,
      cpu: "Intel Core Ultra 7 165H (16C, up to 5.0GHz)",
      gpu: "Intel Arc (8 Xe-cores)",
      ram: "32GB LPDDR5",
      storage: "2TB PCIe Gen4 SSD",
      display: "8.4\" 2.5K OLED 144Hz",
      battery: "65Wh",
      weight: "789g",
      os: "Windows 11 Home",
      connectivity: "Wi-Fi 6E, Bluetooth 5.3, Thunderbolt 4",
      perfGaming: 85,
      perfBattery: 62,
      perfPortable: 50,
      perfCooling: 78,
      perfValue: 65,
      images: [
        "https://images.unsplash.com/photo-1633259584604-afdc243122ea?w=800",
      ],
    },
    {
      slug: "steam-deck-512-lcd",
      name: "Steam Deck 512GB LCD",
      brand: "Valve",
      model: "1030",
      description:
        "Steam Deck รุ่น LCD ราคาประหยัด สำหรับผู้ที่ต้องการประสบการณ์การเล่นเกมพกพาจาก Steam ในราคาที่เข้าถึงได้ กับไลบรารีเกมนับพัน",
      price: 15900,
      salePrice: null,
      stock: 10,
      categoryId: handheldCat.id,
      featured: false,
      cpu: "AMD Custom APU 0405 (4C/8T, up to 3.5GHz)",
      gpu: "AMD RDNA 2 (8 CUs)",
      ram: "16GB LPDDR5",
      storage: "512GB NVMe SSD",
      display: "7\" FHD IPS LCD 60Hz",
      battery: "40Wh",
      weight: "669g",
      os: "SteamOS 3.x",
      connectivity: "Wi-Fi 5, Bluetooth 5.0, USB-C 3.2 Gen2",
      perfGaming: 72,
      perfBattery: 75,
      perfPortable: 70,
      perfCooling: 70,
      perfValue: 95,
      images: [
        "https://images.unsplash.com/photo-1662547843987-85e82ceeda0c?w=800",
      ],
    },
    {
      slug: "dock-usb-c-7-in-1",
      name: "USB-C Gaming Dock 7-in-1",
      brand: "Docking Hub",
      model: "GD-700",
      description:
        "Dock USB-C สำหรับ Handheld PC ทุกรุ่น ต่อจอ 4K@60Hz, HDMI, 3x USB-A, SD Card, LAN Gigabit และ PD 100W พร้อมใช้งานทันที",
      price: 1990,
      salePrice: 1590,
      stock: 20,
      categoryId: accessoryCat.id,
      featured: false,
      cpu: null,
      gpu: null,
      ram: null,
      storage: null,
      display: "รองรับ 4K@60Hz ผ่าน HDMI",
      battery: null,
      weight: "150g",
      os: null,
      connectivity: "USB-C, 3x USB-A 3.0, HDMI 2.0, SD/MicroSD, LAN, PD 100W",
      perfGaming: 0,
      perfBattery: 0,
      perfPortable: 0,
      perfCooling: 0,
      perfValue: 90,
      images: [
        "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800",
      ],
    },
  ];

  for (const p of products) {
    const { images, ...productData } = p;
    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: productData,
    });

    // Add images
    await prisma.productImage.deleteMany({ where: { productId: product.id } });
    for (let i = 0; i < images.length; i++) {
      await prisma.productImage.create({
        data: {
          productId: product.id,
          url: images[i],
          alt: `${productData.name} ภาพที่ ${i + 1}`,
          isPrimary: i === 0,
          order: i,
        },
      });
    }
  }

  // Coupons
  await prisma.coupon.upsert({
    where: { code: "NEWUSER" },
    update: {},
    create: {
      code: "NEWUSER",
      type: "PERCENT",
      value: 10,
      minPurchase: 5000,
      maxUses: 100,
    },
  });

  await prisma.coupon.upsert({
    where: { code: "HANDHELD500" },
    update: {},
    create: {
      code: "HANDHELD500",
      type: "FIXED",
      value: 500,
      minPurchase: 15000,
    },
  });

  // Blog Posts
  await prisma.blogPost.upsert({
    where: { slug: "rog-ally-x-vs-steam-deck-oled-review" },
    update: {},
    create: {
      slug: "rog-ally-x-vs-steam-deck-oled-review",
      title: "ROG Ally X vs Steam Deck OLED: อันไหนดีกว่า?",
      excerpt:
        "เปรียบเทียบ Handheld PC สองรุ่นยอดนิยม ROG Ally X และ Steam Deck OLED แบบละเอียดทุกด้าน ทั้งประสิทธิภาพ แบตเตอรี่ และราคา",
      content: `# ROG Ally X vs Steam Deck OLED

## บทนำ

สองยักษ์ใหญ่แห่งวงการ Handheld Gaming PC มาเจอกันแล้ว...

## ประสิทธิภาพ

ROG Ally X ใช้ AMD Ryzen Z1 Extreme ที่แรงกว่า Steam Deck อย่างเห็นได้ชัด...

## แบตเตอรี่

Steam Deck OLED ชนะในเรื่องนี้ด้วยแบตขนาด 50Wh ที่ให้เวลาเล่น 2-3 ชั่วโมงต่อการชาร์จ...

## สรุป

ROG Ally X เหมาะสำหรับผู้ที่ต้องการประสิทธิภาพสูงสุด ส่วน Steam Deck OLED เหมาะสำหรับผู้ที่ต้องการความคุ้มค่า`,
      coverImage: "https://images.unsplash.com/photo-1625842268584-8f3296236761?w=1200",
      tags: '["review", "rog ally", "steam deck", "comparison"]',
      author: "Admin",
      published: true,
      publishedAt: new Date(),
    },
  });

  await prisma.blogPost.upsert({
    where: { slug: "best-handheld-gaming-2024" },
    update: {},
    create: {
      slug: "best-handheld-gaming-2024",
      title: "5 Handheld Gaming ที่ดีที่สุดในปี 2024",
      excerpt:
        "รวม 5 Handheld Gaming PC ที่น่าซื้อที่สุดในปี 2024 ทั้งด้านราคา ประสิทธิภาพ และความพกพา",
      content: `# 5 Handheld Gaming ที่ดีที่สุดในปี 2024

เกมแบบพกพามาแรงมากขึ้นทุกปี...

## 1. ASUS ROG Ally X

ดีที่สุดในด้านประสิทธิภาพ...

## 2. Steam Deck OLED

ดีที่สุดในด้านราคาต่อประสิทธิภาพ...`,
      coverImage: "https://images.unsplash.com/photo-1580327344181-c1163234e5a0?w=1200",
      tags: '["top5", "handheld gaming", "buying guide"]',
      author: "Admin",
      published: true,
      publishedAt: new Date(),
    },
  });

  await prisma.blogPost.upsert({
    where: { slug: "handheld-gaming-tips-windows" },
    update: {},
    create: {
      slug: "handheld-gaming-tips-windows",
      title: "10 เคล็ดลับ Optimize Windows สำหรับ Handheld Gaming",
      excerpt:
        "ปรับ Windows ให้เหมาะกับการเล่นเกมบน Handheld PC เพื่อประสิทธิภาพสูงสุดและแบตเตอรี่ยาวนาน",
      content: `# 10 เคล็ดลับ Optimize Windows

## 1. ปิด Background Apps ที่ไม่จำเป็น

...

## 2. ตั้ง Power Profile เป็น Balanced

...`,
      coverImage: "https://images.unsplash.com/photo-1633259584604-afdc243122ea?w=1200",
      tags: '["tips", "windows", "optimize", "gaming"]',
      author: "Admin",
      published: true,
      publishedAt: new Date(),
    },
  });

  console.log("✅ Seeding completed!");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
