import { createFormHuman, FORM_COOKIE_MAX_AGE } from "@/features/human/form";
export const ASPIRATION_COOKIE = "tud_aspiration";
export const ASPIRATION_COOKIE_MAX_AGE = FORM_COOKIE_MAX_AGE;
// Instance sendiri: jatah IP dan scope cookie tidak bercampur dengan pengaduan.
export const { exchangeToken, checkHuman, takeSubmitSlot } = createFormHuman("aspiration", "ASPIRATIONS_UNAVAILABLE");
