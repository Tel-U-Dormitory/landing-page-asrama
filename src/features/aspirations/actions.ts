"use server";
import { cookies, headers } from "next/headers";
import { callAspirations, type AspirationInput } from "./api";
import { aspirationEnabled } from "./config";
import { ASPIRATION_COOKIE, ASPIRATION_COOKIE_MAX_AGE, exchangeToken, checkHuman, takeSubmitSlot } from "./human";

const off = { ok: false, code: "ASPIRATIONS_UNAVAILABLE", fields: [] as string[] } as const;
async function reporterIp() {
  return (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim() || undefined;
}
export async function verifyAspirationHuman(token: string, formKey: string) {
  if (!aspirationEnabled()) return off;
  const result = await exchangeToken(process.env, token, formKey, await reporterIp());
  if (!result.ok) return result;
  if (result.cookie) (await cookies()).set(ASPIRATION_COOKIE, result.cookie, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: ASPIRATION_COOKIE_MAX_AGE,
  });
  return { ok: true } as const;
}
export async function sendAspiration(input: AspirationInput, formKey: string) {
  if (!aspirationEnabled()) return off;
  if (typeof formKey !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(formKey)) {
    return { ok: false, code: "INVALID_ASPIRATION", fields: [] as string[] } as const;
  }
  const ip = await reporterIp();
  const jar = await cookies();
  const denied = await checkHuman(process.env, jar.get(ASPIRATION_COOKIE)?.value, formKey) ?? takeSubmitSlot(process.env, ip);
  if (denied) return denied;
  const result = await callAspirations(process.env, input, { "idempotency-key": formKey, ...(ip ? { "x-reporter-ip": ip } : {}) });
  if (result.ok) jar.delete(ASPIRATION_COOKIE);
  return result;
}
