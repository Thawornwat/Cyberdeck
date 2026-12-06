import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { requireAuth } from "@/lib/auth-guard";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { SUPABASE_UPLOAD_BUCKET } from "@/lib/slip-validator";

export const dynamic = "force-dynamic";

const ALLOWED_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

function hasValidImageSignature(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;

  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === "image/gif") {
    const header = buffer.subarray(0, 6).toString("ascii");
    return header === "GIF87a" || header === "GIF89a";
  }
  if (mimeType === "image/webp") {
    const riff = buffer.subarray(0, 4).toString("ascii");
    const webp = buffer.subarray(8, 12).toString("ascii");
    return riff === "RIFF" && webp === "WEBP";
  }
  return false;
}

async function ensureSupabaseBucket(supabaseUrl: string, serviceKey: string) {
  const res = await fetch(`${supabaseUrl}/storage/v1/bucket`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      id: SUPABASE_UPLOAD_BUCKET,
      name: SUPABASE_UPLOAD_BUCKET,
      public: true,
    }),
  });

  // 200/201 created, 409 already exists
  if (!res.ok && res.status !== 409) {
    const text = await res.text().catch(() => "");
    if (!text.toLowerCase().includes("already exists")) {
      throw new Error(`Supabase bucket check failed (${res.status}): ${text}`);
    }
  }
}

async function uploadToSupabaseStorage(
  supabaseUrl: string,
  serviceKey: string,
  objectPath: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  await ensureSupabaseBucket(supabaseUrl, serviceKey);

  const uploadRes = await fetch(
    `${supabaseUrl}/storage/v1/object/${SUPABASE_UPLOAD_BUCKET}/${objectPath}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
        "Content-Type": contentType,
        "x-upsert": "false",
      },
      body: new Uint8Array(buffer),
    }
  );

  if (!uploadRes.ok) {
    const errText = await uploadRes.text().catch(() => "");
    throw new Error(`Supabase upload failed (${uploadRes.status}): ${errText}`);
  }

  return `${supabaseUrl}/storage/v1/object/public/${SUPABASE_UPLOAD_BUCKET}/${objectPath}`;
}

export async function POST(req: Request) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse || !user) return errorResponse!;

    const ip = getClientIp(req);
    const rate = checkRateLimit(`upload:${user.id}:${ip}`, 20, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `อัปโหลดถี่เกินไป กรุณารอ ${rate.retryAfterSec} วินาที` },
        { status: 429 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const folderRaw = String(formData.get("folder") || "slips");

    // Only admins can upload to products directory
    const folder =
      folderRaw === "products" && user.role === "ADMIN" ? "products" : "slips";

    if (!file) {
      return NextResponse.json(
        { error: "กรุณาเลือกไฟล์รูปภาพที่ต้องการอัปโหลด" },
        { status: 400 }
      );
    }

    const ext = ALLOWED_EXT[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "รองรับเฉพาะไฟล์รูปภาพ (JPG, PNG, WEBP, GIF)" },
        { status: 400 }
      );
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "ขนาดไฟล์ต้องไม่เกิน 10MB" },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    if (!hasValidImageSignature(buffer, file.type)) {
      return NextResponse.json(
        { error: "ไฟล์ไม่ถูกต้องหรือไม่ใช่ไฟล์รูปภาพแท้" },
        { status: 400 }
      );
    }

    const cleanBase = path
      .basename(file.name, path.extname(file.name))
      .replace(/[^a-zA-Z0-9-_]/g, "")
      .slice(0, 20);
    const filename = `${cleanBase || folder}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 6)}${ext}`;
    const objectPath = `${folder}/${filename}`;

    const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
    const serviceKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "";

    if (supabaseUrl && serviceKey) {
      const publicUrl = await uploadToSupabaseStorage(
        supabaseUrl,
        serviceKey,
        objectPath,
        buffer,
        file.type
      );

      return NextResponse.json({
        success: true,
        url: publicUrl,
        filename,
        storage: "supabase",
      });
    }

    // On Vercel serverless, local filesystem is ephemeral
    if (process.env.VERCEL === "1") {
      return NextResponse.json(
        {
          error:
            "ยังไม่ได้ตั้งค่า SUPABASE_SERVICE_ROLE_KEY สำหรับจัดเก็บรูปภาพบน Supabase Storage",
        },
        { status: 500 }
      );
    }

    // Local development fallback when SUPABASE_SERVICE_ROLE_KEY is not yet configured
    const uploadsDir = path.join(process.cwd(), "public", "uploads", folder);
    await mkdir(uploadsDir, { recursive: true });
    await writeFile(path.join(uploadsDir, filename), buffer);

    return NextResponse.json({
      success: true,
      url: `/uploads/${objectPath}`,
      filename,
      storage: "local",
    });
  } catch (error: any) {
    console.error("Upload Error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการอัปโหลดรูปภาพ" },
      { status: 500 }
    );
  }
}
