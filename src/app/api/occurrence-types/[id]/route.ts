import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { OccurrenceTypeSchema } from "@/lib/schemas";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!session.user.schoolId) return NextResponse.json({ error: "Escola não selecionada" }, { status: 403 });

  const body = await request.json();
  const parsed = OccurrenceTypeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
  }
  const { name, color, severity } = parsed.data;

  const { id } = await params;
  const updated = await prisma.occurrenceType.update({
    where: { id, schoolId: session.user.schoolId },
    data: { name, color, ...(severity && { severity }) },
  });
  return NextResponse.json(updated);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!session.user.schoolId) return NextResponse.json({ error: "Escola não selecionada" }, { status: 403 });

  const { id } = await params;
  await prisma.occurrenceType.delete({ where: { id, schoolId: session.user.schoolId } });
  return NextResponse.json({ success: true });
}
