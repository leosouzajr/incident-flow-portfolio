import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const BatchGradesSchema = z.object({
  assessmentId: z.string().min(1),
  grades: z
    .array(z.object({ studentId: z.string().min(1), grade: z.number().min(0) }))
    .min(1, "Nenhuma nota fornecida"),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = BatchGradesSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
  }
  const { assessmentId, grades } = parsed.data;

  // Verify the assessment belongs to this user
  const assessment = await prisma.assessment.findFirst({
    where: { id: assessmentId, offering: { class: { userId: session.user.id } } },
  });
  if (!assessment) return NextResponse.json({ error: "Avaliação não encontrada" }, { status: 404 });

  await prisma.$transaction(
    grades.map(({ studentId, grade }) =>
      prisma.studentGrade.upsert({
        where: { assessmentId_studentId: { assessmentId, studentId } },
        update: { grade },
        create: { assessmentId, studentId, grade },
      })
    )
  );

  return NextResponse.json({ saved: grades.length });
}
