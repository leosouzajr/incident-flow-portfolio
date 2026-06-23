import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { UpdateStudentSchema } from "@/lib/schemas";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = UpdateStudentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
  }
  const { name, registrationNumber, classId } = parsed.data;

  // Verifica que a nova turma pertence ao usuário
  const cls = await prisma.class.findUnique({ where: { id: classId, userId: session.user.id } });
  if (!cls) return NextResponse.json({ error: "Turma não encontrada" }, { status: 404 });

  const { id } = await params;
  const updated = await prisma.student.update({
    where: { id, class: { userId: session.user.id } },
    data: { name, registrationNumber, classId },
  });
  return NextResponse.json(updated);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  await prisma.student.delete({ where: { id, class: { userId: session.user.id } } });
  return NextResponse.json({ success: true });
}
