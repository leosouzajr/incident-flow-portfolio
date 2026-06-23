import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { GradeSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = GradeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
  }
  const { assessmentId, studentId, grade } = parsed.data;

  const result = await prisma.studentGrade.upsert({
    where: { assessmentId_studentId: { assessmentId, studentId } },
    update: { grade },
    create: { assessmentId, studentId, grade },
  });
  return NextResponse.json(result);
}
