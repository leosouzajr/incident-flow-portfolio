import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} from "@simplewebauthn/server";
import type { AuthenticatorTransportFuture } from "@simplewebauthn/types";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";

// Guards run at request time, not at build time (NEXT_PHASE is set during `next build`)
function assertProductionEnv() {
  if (process.env.NODE_ENV !== "production") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  if (!process.env.WEBAUTHN_RP_ID) throw new Error("WEBAUTHN_RP_ID não configurado para produção");
  if (!process.env.WEBAUTHN_TOKEN_SECRET) throw new Error("WEBAUTHN_TOKEN_SECRET não configurado para produção");
}

export const RP_ID = process.env.WEBAUTHN_RP_ID ?? "localhost";
export const RP_NAME = process.env.WEBAUTHN_RP_NAME ?? "EduSystem";
export const ORIGIN = process.env.WEBAUTHN_ORIGIN ?? "http://localhost:3000";
const TOKEN_SECRET = process.env.WEBAUTHN_TOKEN_SECRET ?? "dev-secret-change-in-production";

const CHALLENGE_TTL_MS = 5 * 60 * 1000; // 5 minutos

export async function saveChallenge(
  challenge: string,
  type: "registration" | "authentication",
  userId?: string
) {
  // Limpa challenges expirados
  await prisma.webAuthnChallenge.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  });
  return prisma.webAuthnChallenge.create({
    data: {
      challenge,
      type,
      userId: userId ?? null,
      expiresAt: new Date(Date.now() + CHALLENGE_TTL_MS),
    },
  });
}

export async function consumeChallengeByUserId(
  userId: string,
  type: "registration" | "authentication"
) {
  const record = await prisma.webAuthnChallenge.findFirst({
    where: { userId, type, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!record) return null;
  await prisma.webAuthnChallenge.delete({ where: { id: record.id } });
  return record;
}

export async function consumeChallengeByValue(
  challenge: string,
  type: "authentication"
) {
  const record = await prisma.webAuthnChallenge.findUnique({
    where: { challenge },
  });
  if (!record || record.type !== type || record.expiresAt < new Date()) {
    if (record) await prisma.webAuthnChallenge.delete({ where: { id: record.id } });
    return null;
  }
  await prisma.webAuthnChallenge.delete({ where: { id: record.id } });
  return record;
}

// Token HMAC de curta duração para bridge WebAuthn → NextAuth
export function createWebAuthnToken(userId: string): string {
  assertProductionEnv();
  const payload = `${userId}:${Date.now()}`;
  const sig = crypto.createHmac("sha256", TOKEN_SECRET).update(payload).digest("hex");
  return Buffer.from(`${payload}:${sig}`).toString("base64url");
}

export function verifyWebAuthnToken(
  token: string
): { userId: string } | null {
  assertProductionEnv();
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf-8");
    const lastColon = decoded.lastIndexOf(":");
    const secondLastColon = decoded.lastIndexOf(":", lastColon - 1);
    const payload = decoded.slice(0, lastColon);
    const sig = decoded.slice(lastColon + 1);
    const issuedAt = Number(decoded.slice(secondLastColon + 1, lastColon));
    const userId = decoded.slice(0, secondLastColon);

    if (!userId || isNaN(issuedAt)) return null;

    const expected = crypto.createHmac("sha256", TOKEN_SECRET).update(payload).digest("hex");
    if (!crypto.timingSafeEqual(Buffer.from(sig, "hex"), Buffer.from(expected, "hex"))) return null;

    // Janela de 60 segundos
    if (Date.now() - issuedAt > 60_000) return null;

    return { userId };
  } catch {
    return null;
  }
}

export {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
};
export type { AuthenticatorTransportFuture };
