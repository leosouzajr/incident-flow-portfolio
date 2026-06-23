import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

type BulkStudent = {
  name: string;
  registrationNumber?: string | null;
  classId: string;
};

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { students }: { students: BulkStudent[] } = await request.json();

  if (!Array.isArray(students) || students.length === 0) {
    return NextResponse.json({ error: "Nenhum aluno para importar" }, { status: 400 });
  }

  const classIds = [...new Set(students.map((s) => s.classId))];
  const validClasses = await prisma.class.findMany({
    where: { id: { in: classIds }, userId: session.user.id },
    select: { id: true },
  });
  const validClassIds = new Set(validClasses.map((c) => c.id));
  if (classIds.some((id) => !validClassIds.has(id))) {
    return NextResponse.json({ error: "Recurso não encontrado" }, { status: 404 });
  }

  const result = await prisma.student.createMany({
    data: students.map(({ name, registrationNumber, classId }) => ({
      name,
      registrationNumber: registrationNumber || null,
      classId,
    })),
    skipDuplicates: true,
  });

  return NextResponse.json({ count: result.count }, { status: 201 });
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { ids } = await request.json() as { ids: string[] };

  if (!Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ error: "Nenhum aluno para excluir" }, { status: 400 });
  }

  const count = await prisma.student.count({
    where: { id: { in: ids }, class: { userId: session.user.id } },
  });
  if (count !== ids.length) {
    return NextResponse.json({ error: "Recurso não encontrado" }, { status: 404 });
  }

  const result = await prisma.student.deleteMany({
    where: { id: { in: ids }, class: { userId: session.user.id } },
  });
  return NextResponse.json({ count: result.count });
}
