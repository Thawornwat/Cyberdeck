import { NextResponse } from "next/server";
import crypto from "crypto";
import nodemailer from "nodemailer";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const EMAIL_REGEX = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildResetEmailHtml(to: string, resetUrl: string) {
  const safeEmail = escapeHtml(to);
  return `
    <div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#131318;color:#fafafa;border-radius:12px;border:1px solid #27272a;">
      <h2 style="margin:0 0 12px;color:#f97316;">CYBERDECK — รีเซ็ตรหัสผ่าน</h2>
      <p style="font-size:14px;color:#d4d4d8;line-height:1.6;">
        มีการร้องขอตั้งรหัสผ่านใหม่สำหรับบัญชี <strong>${safeEmail}</strong>
      </p>
      <p style="margin:24px 0;">
        <a href="${resetUrl}" style="display:inline-block;padding:12px 20px;background:#f97316;color:#09090b;font-weight:bold;text-decoration:none;border-radius:8px;">
          ตั้งรหัสผ่านใหม่
        </a>
      </p>
      <p style="font-size:12px;color:#a1a1aa;line-height:1.5;">
        ลิงก์นี้มีอายุใช้งาน 30 นาที หากคุณไม่ได้เป็นผู้ร้องขอ สามารถเพิกเฉยอีเมลนี้ได้ทันที
      </p>
    </div>
  `;
}

async function sendViaGmail(to: string, resetUrl: string): Promise<boolean> {
  const gmailUser = process.env.GMAIL_USER?.trim();
  const appPass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "").trim();
  if (!gmailUser || !appPass) return false;

  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: gmailUser,
        pass: appPass,
      },
    });

    await transporter.sendMail({
      from: `CYBERDECK <${gmailUser}>`,
      to,
      subject: "รีเซ็ตรหัสผ่านบัญชี CYBERDECK ของคุณ",
      html: buildResetEmailHtml(to, resetUrl),
    });

    return true;
  } catch (err) {
    console.error("Gmail SMTP send error:", err);
    return false;
  }
}

async function sendViaResend(to: string, resetUrl: string): Promise<boolean> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (!resendKey) return false;

  const from = process.env.EMAIL_FROM || "CYBERDECK <onboarding@resend.dev>";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: "รีเซ็ตรหัสผ่านบัญชี CYBERDECK ของคุณ",
        html: buildResetEmailHtml(to, resetUrl),
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error("Resend email error:", res.status, errText);
      return false;
    }

    return true;
  } catch (err) {
    console.error("Resend request error:", err);
    return false;
  }
}

async function sendResetEmail(to: string, resetUrl: string): Promise<boolean> {
  if (await sendViaGmail(to, resetUrl)) {
    return true;
  }
  return sendViaResend(to, resetUrl);
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`forgot:${ip}`, 5, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `ส่งคำขอถี่เกินไป กรุณารอ ${rate.retryAfterSec} วินาที` },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => null);
    const email = String(body?.email || "").toLowerCase().trim();

    if (!EMAIL_REGEX.test(email) || email.length > 120) {
      return NextResponse.json(
        { error: "รูปแบบอีเมลไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const emailRate = checkRateLimit(`forgot:email:${email}`, 3, 600_000);
    if (!emailRate.allowed) {
      return NextResponse.json({
        success: true,
        message:
          "หากอีเมลนี้มีบัญชีในระบบ เราได้ส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ให้เรียบร้อยแล้ว",
      });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true },
    });

    const genericMessage =
      "หากอีเมลนี้มีบัญชีในระบบ เราได้ส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ให้เรียบร้อยแล้ว";

    if (!user) {
      return NextResponse.json({
        success: true,
        message: genericMessage,
      });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const identifier = `reset:${email}`;
    const expires = new Date(Date.now() + 30 * 60 * 1000);

    await prisma.$transaction([
      prisma.verificationToken.deleteMany({ where: { identifier } }),
      prisma.verificationToken.create({
        data: {
          identifier,
          token: tokenHash,
          expires,
        },
      }),
    ]);

    const baseUrl = (
      process.env.NEXTAUTH_URL || new URL(req.url).origin
    ).replace(/\/+$/, "");
    const resetUrl = `${baseUrl}/reset-password?token=${rawToken}&email=${encodeURIComponent(
      email
    )}`;

    const emailSent = await sendResetEmail(email, resetUrl);
    if (!emailSent) {
      console.info(`[Password Reset Dev Link] ${email}: ${resetUrl}`);
    }

    return NextResponse.json({
      success: true,
      message: genericMessage,
      ...(process.env.NODE_ENV !== "production" && !emailSent
        ? { devResetUrl: resetUrl }
        : {}),
    });
  } catch (error) {
    console.error("Forgot Password Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถดำเนินการรีเซ็ตรหัสผ่านได้ในขณะนี้" },
      { status: 500 }
    );
  }
}
