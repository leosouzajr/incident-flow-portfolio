import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { OccurrenceTypeSchema } from "@/lib/schemas";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const schoolId = session.user.schoolId;

  const types = await prisma.occurrenceType.findMany({
    where: schoolId ? { OR: [{ schoolId }, { schoolId: null }] } : { schoolId: null },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(types);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const schoolId = session.user.schoolId;
  if (!schoolId) return NextResponse.json({ error: "Escola não selecionada" }, { status: 403 });

  const body = await request.json();
  const parsed = OccurrenceTypeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
  }
  const { name, color, severity } = parsed.data;

  const created = await prisma.occurrenceType.create({
    data: { name, color, severity: severity ?? "MEDIA", schoolId },
  });
  return NextResponse.json(created, { status: 201 });
}
