import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import {
  generateAuthenticationOptions,
  saveChallenge,
  RP_ID,
} from "@/lib/webauthn";
import type { AuthenticatorTransportFuture } from "@/lib/webauthn";

export async function POST(request: Request) {
  const limited = rateLimit(request, "webauthn:authenticate", 10);
  if (limited) return limited;

  try {
    const body = (await request.json().catch(() => ({}))) as { email?: string };

    let allowCredentials:
      | { id: Uint8Array; type: "public-key"; transports: AuthenticatorTransportFuture[] }[]
      | undefined;
    let requestedUserId: string | undefined;

    if (body.email) {
      const user = await prisma.user.findUnique({
        where: { email: body.email },
        include: { webAuthnCredentials: true },
      });
      if (user) {
        requestedUserId = user.id;
        if (user.webAuthnCredentials.length) {
          allowCredentials = user.webAuthnCredentials.map((c) => ({
            id: new Uint8Array(Buffer.from(c.credentialId, "base64url")),
            type: "public-key" as const,
            transports: c.transports as AuthenticatorTransportFuture[],
          }));
        }
      }
    }

    const options = await generateAuthenticationOptions({
      rpID: RP_ID,
      userVerification: "preferred",
      allowCredentials,
    });

    await saveChallenge(options.challenge, "authentication", requestedUserId);

    return NextResponse.json(options);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro interno";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
