import { NextResponse } from "next/server";

const store = new Map<string, number[]>();
const WINDOW_MS = 60_000;

export function rateLimit(request: Request, key: string, max = 5): NextResponse | null {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";
  const id = `${key}:${ip}`;
  const now = Date.now();
  const hits = (store.get(id) ?? []).filter((t) => now - t < WINDOW_MS);
  hits.push(now);
  store.set(id, hits);
  if (hits.length > max) {
    return NextResponse.json(
      { error: "Muitas tentativas. Tente novamente em 1 minuto." },
      { status: 429 }
    );
  }
  return null;
}
