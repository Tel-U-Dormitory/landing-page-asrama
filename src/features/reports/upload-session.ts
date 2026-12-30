// Leases terbatas untuk unggahan panjang; cookie verifikasi biasa tetap 10 menit.
import { reportCaptcha } from "@/features/human/config";
import { signHuman, verifyHuman } from "@/features/human/cookie";
import { checkHuman } from "./human";
type Env = Record<string, string | undefined>;
export const REPORT_UPLOAD_COOKIE = "tud_report_upload";
export const REPORT_UPLOAD_MAX_AGE = 60 * 60;
const scope = (formKey: string) => `report-upload:${formKey}`;

export async function checkReportSession(env: Env, humanCookie: string | undefined, uploadCookie: string | undefined, formKey: string, now = Date.now()) {
  const denied = await checkHuman(env, humanCookie, formKey);
  if (!denied || denied.code !== "HUMAN_REQUIRED") return denied;
  const captcha = reportCaptcha(env);
  if (captcha.mode === "on" && await verifyHuman(captcha.keys.cookieSecret, scope(formKey), uploadCookie, REPORT_UPLOAD_MAX_AGE, now)) return null;
  return denied;
}
export async function issueUploadSession(env: Env, humanCookie: string | undefined, uploadCookie: string | undefined, formKey: string) {
  const captcha = reportCaptcha(env);
  if (captcha.mode !== "on") return null;
  // Tidak diperpanjang dengan setiap panggilan parts/complete atau unggahan baru.
  if (await verifyHuman(captcha.keys.cookieSecret, scope(formKey), uploadCookie, REPORT_UPLOAD_MAX_AGE)) return null;
  if (await checkHuman(env, humanCookie, formKey)) return null;
  return signHuman(captcha.keys.cookieSecret, scope(formKey), REPORT_UPLOAD_MAX_AGE);
}
