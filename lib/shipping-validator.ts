export const THAI_PROVINCE_POSTAL_PREFIX: Record<string, string[]> = {
  // Zone 1: Central (10xxx - 18xxx)
  กรุงเทพมหานคร: ["10"],
  สมุทรปราการ: ["10"],
  นนทบุรี: ["11"],
  ปทุมธานี: ["12"],
  พระนครศรีอยุธยา: ["13"],
  อ่างทอง: ["14"],
  ลพบุรี: ["15"],
  สิงห์บุรี: ["16"],
  ชัยนาท: ["17"],
  สระบุรี: ["18"],
  // Zone 2: Eastern (20xxx - 27xxx)
  ชลบุรี: ["20"],
  ระยอง: ["21"],
  จันทบุรี: ["22"],
  ตราด: ["23"],
  ฉะเชิงเทรา: ["24"],
  ปราจีนบุรี: ["25"],
  นครนายก: ["26"],
  สระแก้ว: ["27"],
  // Zone 3: Northeastern 1 (30xxx - 39xxx)
  นครราชสีมา: ["30"],
  บุรีรัมย์: ["31"],
  สุรินทร์: ["32"],
  ศรีสะเกษ: ["33"],
  อุบลราชธานี: ["34"],
  ยโสธร: ["35"],
  ชัยภูมิ: ["36"],
  อำนาจเจริญ: ["37"],
  บึงกาฬ: ["38"],
  หนองบัวลำภู: ["39"],
  // Zone 4: Northeastern 2 (40xxx - 49xxx)
  ขอนแก่น: ["40"],
  อุดรธานี: ["41"],
  เลย: ["42"],
  หนองคาย: ["43"],
  มหาสารคาม: ["44"],
  ร้อยเอ็ด: ["45"],
  กาฬสินธุ์: ["46"],
  สกลนคร: ["47"],
  นครพนม: ["48"],
  มุกดาหาร: ["49"],
  // Zone 5: Upper Northern (50xxx - 58xxx)
  เชียงใหม่: ["50"],
  ลำพูน: ["51"],
  ลำปาง: ["52"],
  อุตรดิตถ์: ["53"],
  แพร่: ["54"],
  น่าน: ["55"],
  พะเยา: ["56"],
  เชียงราย: ["57"],
  แม่ฮ่องสอน: ["58"],
  // Zone 6: Lower Northern (60xxx - 67xxx)
  นครสวรรค์: ["60"],
  อุทัยธานี: ["61"],
  กำแพงเพชร: ["62"],
  ตาก: ["63"],
  สุโขทัย: ["64"],
  พิษณุโลก: ["65"],
  พิจิตร: ["66"],
  เพชรบูรณ์: ["67"],
  // Zone 7: Western / Lower Central (70xxx - 77xxx)
  ราชบุรี: ["70"],
  กาญจนบุรี: ["71"],
  สุพรรณบุรี: ["72"],
  นครปฐม: ["73"],
  สมุทรสาคร: ["74"],
  สมุทรสงคราม: ["75"],
  เพชรบุรี: ["76"],
  ประจวบคีรีขันธ์: ["77"],
  // Zone 8: Southern (80xxx - 86xxx)
  นครศรีธรรมราช: ["80"],
  กระบี่: ["81"],
  พังงา: ["82"],
  ภูเก็ต: ["83"],
  สุราษฎร์ธานี: ["84"],
  ระนอง: ["85"],
  ชุมพร: ["86"],
  // Zone 9: Southern Border (90xxx - 96xxx)
  สงขลา: ["90"],
  สตูล: ["91"],
  ตรัง: ["92"],
  พัทลุง: ["93"],
  ปัตตานี: ["94"],
  ยะลา: ["95"],
  นราธิวาส: ["96"],
};

export const THAI_PROVINCES = Object.keys(THAI_PROVINCE_POSTAL_PREFIX);

const DUMMY_PATTERNS = [
  /\b(test|testing|asdf|qwer|zxcv|lorem|ipsum|dummy|fake|none|null)\b/i,
  /(กขค|กดเ|ฟหก|ทดลอง|สมมติ|ไม่ระบุ|ไม่มี|มั่ว)/,
  /(.)\1{4,}/,
];

function isDummyText(value: string): boolean {
  return DUMMY_PATTERNS.some((re) => re.test(value));
}

export function normalizeThaiPhone(raw: string): string {
  let digits = String(raw || "").replace(/[^\d+]/g, "");
  if (digits.startsWith("+66")) {
    digits = "0" + digits.slice(3);
  } else if (digits.startsWith("66") && digits.length === 11) {
    digits = "0" + digits.slice(2);
  }
  return digits.replace(/\D/g, "");
}

export function validateRecipientName(rawName: string): string | null {
  const name = String(rawName || "").trim().replace(/\s+/g, " ");
  if (!name) return "กรุณากรอกชื่อ - นามสกุล ผู้รับ";
  if (name.length < 4 || name.length > 80) {
    return "ชื่อ - นามสกุลต้องมีความยาว 4–80 ตัวอักษร";
  }
  if (/\d/.test(name)) {
    return "ชื่อผู้รับไม่ควรมีตัวเลข กรุณากรอกชื่อ-นามสกุลจริง";
  }
  if (!/^[ก-๙a-zA-Z\s.\-']+$/.test(name)) {
    return "ชื่อผู้รับต้องเป็นตัวอักษรภาษาไทยหรือภาษาอังกฤษเท่านั้น";
  }
  if (isDummyText(name) || /(.)\1{3,}/.test(name)) {
    return "กรุณากรอกชื่อ-นามสกุลจริงสำหรับการจัดส่ง";
  }
  const parts = name.split(" ").filter((p) => p.replace(/[^ก-๙a-zA-Z]/g, "").length >= 2);
  if (parts.length < 2) {
    return "กรุณากรอกทั้งชื่อจริงและนามสกุล (เว้นวรรคระหว่างชื่อกับนามสกุล)";
  }
  return null;
}

export function validateThaiPhone(rawPhone: string): string | null {
  const digits = normalizeThaiPhone(rawPhone);
  if (!digits) return "กรุณากรอกเบอร์โทรศัพท์ผู้รับ";
  const isMobile = /^0[689]\d{8}$/.test(digits);
  const isLandline = /^0[2-7]\d{7}$/.test(digits);
  if (!isMobile && !isLandline) {
    return "เบอร์โทรศัพท์ไม่ถูกต้อง (ต้องเป็นเบอร์ไทย 9–10 หลัก เช่น 0812345678)";
  }
  if (
    digits === "0123456789" ||
    digits === "0987654321" ||
    /^0\d(\d)\1{6,}$/.test(digits) ||
    new Set(digits.slice(2)).size <= 1
  ) {
    return "กรุณากรอกเบอร์โทรศัพท์ที่ติดต่อได้จริง";
  }
  return null;
}

export function validateThaiAddress(rawAddress: string): string | null {
  const address = String(rawAddress || "").trim().replace(/\s+/g, " ");
  if (!address) return "กรุณากรอกที่อยู่จัดส่ง";
  if (address.length < 12 || address.length > 300) {
    return "กรุณากรอกที่อยู่จัดส่งให้ละเอียดอย่างน้อย 12 ตัวอักษร (บ้านเลขที่ ซอย/ถนน ตำบล/แขวง อำเภอ/เขต)";
  }
  if (isDummyText(address)) {
    return "ที่อยู่จัดส่งดูไม่ถูกต้อง กรุณากรอกที่อยู่จริงสำหรับจัดส่งพัสดุ";
  }
  if (!/\d/.test(address)) {
    return "ที่อยู่จัดส่งต้องระบุบ้านเลขที่หรือหมู่ที่ (มีตัวเลข) เพื่อใช้จัดส่งจริง";
  }
  const lettersOnly = address.replace(/[^ก-๙a-zA-Z]/g, "");
  if (lettersOnly.length < 6) {
    return "กรุณาระบุชื่อถนน หมู่บ้าน ตำบล/แขวง และอำเภอ/เขตให้ครบถ้วน";
  }
  if (new Set(lettersOnly.toLowerCase()).size < 4) {
    return "กรุณากรอกที่อยู่จัดส่งจริงให้ชัดเจน";
  }
  return null;
}

export function validateProvinceAndPostal(
  rawProvince: string,
  rawPostalCode: string
): { provinceError: string | null; postalError: string | null } {
  const province = String(rawProvince || "").trim();
  const postalCode = String(rawPostalCode || "").trim();

  let provinceError: string | null = null;
  let postalError: string | null = null;

  const validPrefixes = THAI_PROVINCE_POSTAL_PREFIX[province];
  if (!province || !validPrefixes) {
    provinceError = "กรุณาเลือกจังหวัดในประเทศไทยให้ถูกต้อง";
  }

  if (!postalCode) {
    postalError = "กรุณากรอกรหัสไปรษณีย์ 5 หลัก";
  } else if (!/^[1-9]\d{4}$/.test(postalCode) || new Set(postalCode).size <= 1) {
    postalError = "รหัสไปรษณีย์ต้องเป็นตัวเลขไทย 5 หลัก (เช่น 10110)";
  } else if (validPrefixes && !validPrefixes.includes(postalCode.slice(0, 2))) {
    postalError = `รหัสไปรษณีย์ไม่ตรงกับจังหวัด${province} (ต้องขึ้นต้นด้วย ${validPrefixes.join(", ")})`;
  }

  return { provinceError, postalError };
}

export interface ShippingInput {
  name?: string;
  phone?: string;
  address?: string;
  province?: string;
  postalCode?: string;
}

export function validateShippingInfo(input: ShippingInput) {
  const name = String(input.name || "").trim().replace(/\s+/g, " ");
  const phone = normalizeThaiPhone(input.phone || "");
  const address = String(input.address || "").trim().replace(/\s+/g, " ");
  const province = String(input.province || "").trim();
  const postalCode = String(input.postalCode || "").trim();

  const errors: Record<string, string> = {};

  const nameErr = validateRecipientName(name);
  if (nameErr) errors.name = nameErr;

  const phoneErr = validateThaiPhone(phone);
  if (phoneErr) errors.phone = phoneErr;

  const addrErr = validateThaiAddress(address);
  if (addrErr) errors.address = addrErr;

  const { provinceError, postalError } = validateProvinceAndPostal(province, postalCode);
  if (provinceError) errors.province = provinceError;
  if (postalError) errors.postalCode = postalError;

  const firstError =
    errors.name ||
    errors.phone ||
    errors.address ||
    errors.province ||
    errors.postalCode ||
    null;

  return {
    valid: !firstError,
    errors,
    firstError,
    normalized: {
      name,
      phone,
      address,
      province,
      postalCode,
    },
  };
}

export function verifyStoredOrderShippingText(shippingText: string | null | undefined): {
  isComplete: boolean;
  reason?: string;
} {
  const text = String(shippingText || "").trim();
  if (!text) return { isComplete: false, reason: "ไม่มีข้อมูลที่อยู่จัดส่ง" };

  const phoneMatch = text.match(/โทร:\s*([0-9+\-\s()]+)/);
  const phone = phoneMatch ? normalizeThaiPhone(phoneMatch[1]) : "";
  if (!phone || validateThaiPhone(phone)) {
    return { isComplete: false, reason: "เบอร์โทรศัพท์ไม่ครบหรือรูปแบบไม่ถูกต้อง" };
  }

  const postalMatch = text.match(/\b([1-9]\d{4})\s*$/);
  if (!postalMatch) {
    return { isComplete: false, reason: "ไม่พบรหัสไปรษณีย์ 5 หลักท้ายที่อยู่" };
  }

  const provinceMatch = text.match(/จ\.([^\s\d]+)/);
  if (!provinceMatch || !THAI_PROVINCE_POSTAL_PREFIX[provinceMatch[1]]) {
    return { isComplete: false, reason: "จังหวัดไม่ตรงกับรายชื่อจังหวัดในไทย" };
  }

  const expectedPrefixes = THAI_PROVINCE_POSTAL_PREFIX[provinceMatch[1]];
  if (!expectedPrefixes.includes(postalMatch[1].slice(0, 2))) {
    return {
      isComplete: false,
      reason: `รหัสไปรษณีย์ ${postalMatch[1]} ไม่ตรงกับ จ.${provinceMatch[1]}`,
    };
  }

  const namePart = text.split("(โทร:")[0]?.trim() || "";
  if (validateRecipientName(namePart)) {
    return { isComplete: false, reason: "ชื่อผู้รับไม่ครบถ้วน" };
  }

  const lines = text.split("\n");
  const addrLine = (lines[1] || "")
    .replace(/จ\.[^\s\d]+\s*[1-9]\d{4}\s*$/, "")
    .trim();
  if (validateThaiAddress(addrLine)) {
    return { isComplete: false, reason: "รายละเอียดที่อยู่จัดส่งยังไม่ครบถ้วน" };
  }

  return { isComplete: true };
}
