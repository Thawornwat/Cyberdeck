import generatePayload from "promptpay-qr";
import QRCode from "qrcode";

export const PROMPTPAY_NUMBER =
  process.env.NEXT_PUBLIC_PROMPTPAY_NUMBER || "0812345678";
export const PROMPTPAY_NAME =
  process.env.NEXT_PUBLIC_PROMPTPAY_NAME || "CYBERDECK STORE";

/**
 * Generate a valid EMVCo PromptPay QR Code as a Data URL (base64 PNG)
 * @param amount Total price in THB
 * @param mobileNumber Optional custom promptpay ID (defaults to env)
 */
export async function generatePromptPayQR(
  amount: number,
  mobileNumber: string = PROMPTPAY_NUMBER
): Promise<string> {
  try {
    const cleanNumber = mobileNumber.replace(/[^0-9]/g, "");
    const payload = generatePayload(cleanNumber, { amount });

    const qrDataUrl = await QRCode.toDataURL(payload, {
      width: 400,
      margin: 2,
      color: {
        dark: "#0a0e17",
        light: "#ffffff",
      },
      errorCorrectionLevel: "M",
    });

    return qrDataUrl;
  } catch (error) {
    console.error("Error generating PromptPay QR code:", error);
    throw error;
  }
}
