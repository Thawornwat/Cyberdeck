const LOCAL_SLIP_REGEX = /^\/uploads\/slips\/[a-zA-Z0-9_.-]+$/;
const SUPABASE_FILENAME_REGEX = /^[a-zA-Z0-9_.-]+$/;

export const SUPABASE_UPLOAD_BUCKET = "cyberdeck-uploads";

export function isValidSlipUrl(rawUrl: unknown): boolean {
  if (typeof rawUrl !== "string") return false;
  const url = rawUrl.trim();
  if (!url) return false;

  if (LOCAL_SLIP_REGEX.test(url)) {
    return true;
  }

  const supabaseBase = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
  if (!supabaseBase) return false;

  const expectedPrefix = `${supabaseBase}/storage/v1/object/public/${SUPABASE_UPLOAD_BUCKET}/slips/`;
  if (!url.startsWith(expectedPrefix)) return false;

  const filename = url.slice(expectedPrefix.length);
  return SUPABASE_FILENAME_REGEX.test(filename);
}
