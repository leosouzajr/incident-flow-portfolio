import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  verifyAuthenticationResponse,
  consumeChallengeByValue,
  createWebAuthnToken,
  ORIGIN,
  RP_ID,
} from "@/lib/webauthn";
import type { AuthenticatorTransportFuture } from "@/lib/webauthn";
import type { AuthenticationResponseJSON } from "@simplewebauthn/types";

export async function POST(request: Request) {
  const body = (await request.json()) as AuthenticationResponseJSON;

  const credential = await prisma.webAuthnCredential.findUnique({
    where: { credentialId: body.id },
  });
  if (!credential)
    return NextResponse.json({ error: "Credential não encontrada" }, { status: 400 });

  // Extrai o challenge do clientDataJSON (base64url → JSON)
  const clientData = JSON.parse(
    Buffer.from(body.response.clientDataJSON, "base64url").toString()
  ) as { challenge: string };

  const challengeRecord = await consumeChallengeByValue(clientData.challenge, "authentication");
  if (!challengeRecord)
    return NextResponse.json({ error: "Challenge inválido ou expirado" }, { status: 400 });

  // Se o challenge foi gerado para um usuário específico (email informado no login),
  // garante que a credencial usada pertence a esse mesmo usuário.
  if (challengeRecord.userId && challengeRecord.userId !== credential.userId)
    return NextResponse.json({ error: "Credencial não pertence ao usuário solicitado" }, { status: 403 });

  let verification;
  try {
    verification = await verifyAuthenticationResponse({
      response: body,
      expectedChallenge: challengeRecord.challenge,
      expectedOrigin: ORIGIN,
      expectedRPID: RP_ID,
      requireUserVerification: true,
      authenticator: {
        credentialID: new Uint8Array(Buffer.from(credential.credentialId, "base64url")),
        credentialPublicKey: new Uint8Array(credential.publicKey),
        counter: Number(credential.counter),
        transports: credential.transports as AuthenticatorTransportFuture[],
      },
    });
  } catch {
    return NextResponse.json({ error: "Falha na verificação biométrica" }, { status: 400 });
  }

  if (!verification.verified)
    return NextResponse.json({ error: "Verificação falhou" }, { status: 400 });

  await prisma.webAuthnCredential.update({
    where: { id: credential.id },
    data: {
      counter: BigInt(verification.authenticationInfo.newCounter),
      lastUsedAt: new Date(),
    },
  });

  const token = createWebAuthnToken(credential.userId);

  return NextResponse.json({ verified: true, token });
}
