import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: studentId } = await params;

  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: { class: { select: { id: true, userId: true, code: true, entryYear: true } } },
  });

  if (!student || student.class.userId !== session.user.id) {
    return NextResponse.json({ error: "Aluno não encontrado" }, { status: 404 });
  }

  const offerings = await prisma.offering.findMany({
    where: { classId: student.classId },
    include: {
      discipline: { select: { id: true, name: true } },
      assessments: {
        include: { grades: { where: { studentId } } },
        orderBy: { date: "asc" },
      },
      activities: {
        include: { studentActivities: { where: { studentId } } },
        orderBy: { dueDate: "asc" },
      },
      attitudinalGrades: { where: { studentId } },
      occurrences: {
        where: { studentId },
        include: { type: { select: { severity: true } } },
      },
    },
    orderBy: { discipline: { name: "asc" } },
  });

  return NextResponse.json({ student, offerings });
}
