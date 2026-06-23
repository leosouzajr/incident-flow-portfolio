import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { rateLimit } from "@/lib/rate-limit";
import { VerifyPasswordSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  const limited = rateLimit(request, "auth:verify-password");
  if (limited) return limited;

  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ valid: false }, { status: 401 });

  const body = await request.json();
  const parsed = VerifyPasswordSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ valid: false });

  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) return NextResponse.json({ valid: false });

  const valid = await bcrypt.compare(parsed.data.password, user.password);
  return NextResponse.json({ valid });
}
