import { NextResponse, type NextRequest } from "next/server";
import { gateConfig } from "@/features/human/config";
import { GATE_COOKIE, GATE_MAX_AGE, verifyHuman } from "@/features/human/cookie";
import { isCrawler, isOpenPath, safeNext } from "@/features/human/guard";

// Jawaban gerbang bergantung pada cookie pengunjung, jadi tidak boleh disimpan cache bersama.
const noStore = { "cache-control": "private, no-store" };

// Dipisah dari `proxy` supaya bisa dites dengan env rekaan.
export async function gateResponse(request: NextRequest, env: Record<string, string | undefined>) {
  const keys = gateConfig(env);
  if (!keys) return NextResponse.next();
  const { pathname, searchParams } = request.nextUrl;
  if (isOpenPath(pathname) || isCrawler(request.headers.get("user-agent"))) return NextResponse.next();
  if (await verifyHuman(keys.cookieSecret, "gate", request.cookies.get(GATE_COOKIE)?.value, GATE_MAX_AGE)) {
    return NextResponse.next();
  }
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new NextResponse("Verifikasi diperlukan. Muat ulang halaman.", { status: 403, headers: noStore });
  }
  // Parameter internal Next untuk navigasi di dalam situs tidak ikut dibawa.
  const query = new URLSearchParams(searchParams);
  query.delete("_rsc");
  const target = safeNext(query.size ? `${pathname}?${query}` : pathname);
  // Proxy Next mewajibkan URL absolut; host dan protokolnya diambil dari request yang masuk.
  const verify = request.nextUrl.clone();
  verify.pathname = "/verifikasi";
  verify.search = `?next=${encodeURIComponent(target)}`;
  verify.hash = "";
  const response = NextResponse.redirect(verify, 307);
  response.headers.set("cache-control", noStore["cache-control"]);
  return response;
}

export function proxy(request: NextRequest) {
  return gateResponse(request, process.env);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
