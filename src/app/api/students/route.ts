import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { StudentSchema } from "@/lib/schemas";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const students = await prisma.student.findMany({
    where: { class: { userId: session.user.id } },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(students);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = StudentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
  }
  const { name, registrationNumber, classId } = parsed.data;

  const cls = await prisma.class.findUnique({ where: { id: classId, userId: session.user.id } });
  if (!cls) return NextResponse.json({ error: "Turma não encontrada" }, { status: 404 });

  const created = await prisma.student.create({ data: { name, registrationNumber, classId } });
  return NextResponse.json(created, { status: 201 });
}
