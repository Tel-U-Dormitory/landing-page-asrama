// Pertahankan cookie, scope, dan batas pengaduan; mesin yang sama dipakai aspirasi.
import { createFormHuman, FORM_COOKIE_MAX_AGE } from "@/features/human/form";
export type { HumanFailure } from "@/features/human/form";
export const REPORT_COOKIE = "tud_report";
export const REPORT_COOKIE_MAX_AGE = FORM_COOKIE_MAX_AGE;
export const { exchangeToken, checkHuman, takeSubmitSlot } = createFormHuman("report", "REPORTS_UNAVAILABLE");
