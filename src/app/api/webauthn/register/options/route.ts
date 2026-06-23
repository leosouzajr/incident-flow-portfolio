import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  generateRegistrationOptions,
  saveChallenge,
  RP_ID,
  RP_NAME,
} from "@/lib/webauthn";
import type { AuthenticatorTransportFuture } from "@/lib/webauthn";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { webAuthnCredentials: true },
  });
  if (!user)
    return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });

  const options = await generateRegistrationOptions({
    rpName: RP_NAME,
    rpID: RP_ID,
    userID: user.id,
    userName: user.email,
    userDisplayName: user.email,
    excludeCredentials: user.webAuthnCredentials.map((c) => ({
      id: new Uint8Array(Buffer.from(c.credentialId, "base64url")),
      type: "public-key" as const,
      transports: c.transports as AuthenticatorTransportFuture[],
    })),
    authenticatorSelection: {
      residentKey: "preferred",
      userVerification: "preferred",
    },
    supportedAlgorithmIDs: [-7, -257],
  });

  await saveChallenge(options.challenge, "registration", session.user.id);

  return NextResponse.json(options);
}
