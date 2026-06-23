import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  verifyRegistrationResponse,
  consumeChallengeByUserId,
  ORIGIN,
  RP_ID,
} from "@/lib/webauthn";
import type { RegistrationResponseJSON } from "@simplewebauthn/types";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const body = (await request.json()) as RegistrationResponseJSON;

  const challengeRecord = await consumeChallengeByUserId(session.user.id, "registration");
  if (!challengeRecord)
    return NextResponse.json({ error: "Challenge inválido ou expirado" }, { status: 400 });

  let verification;
  try {
    verification = await verifyRegistrationResponse({
      response: body,
      expectedChallenge: challengeRecord.challenge,
      expectedOrigin: ORIGIN,
      expectedRPID: RP_ID,
      requireUserVerification: true,
    });
  } catch {
    return NextResponse.json({ error: "Falha na verificação" }, { status: 400 });
  }

  if (!verification.verified || !verification.registrationInfo)
    return NextResponse.json({ error: "Verificação falhou" }, { status: 400 });

  const {
    credentialID,
    credentialPublicKey,
    counter,
    credentialDeviceType,
    credentialBackedUp,
  } = verification.registrationInfo;

  await prisma.webAuthnCredential.create({
    data: {
      userId: session.user.id,
      credentialId: Buffer.from(credentialID).toString("base64url"),
      publicKey: Buffer.from(credentialPublicKey),
      counter: BigInt(counter),
      deviceType: credentialDeviceType,
      backedUp: credentialBackedUp,
      transports: body.response.transports ?? [],
    },
  });

  return NextResponse.json({ verified: true });
}
