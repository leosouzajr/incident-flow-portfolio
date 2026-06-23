import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AttitudinalGradeSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = AttitudinalGradeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
  }
  const { offeringId, studentId, participacao, comportamento, gradeOverride } = parsed.data;

  const upserted = await prisma.studentAttitudinalGrade.upsert({
    where: { offeringId_studentId: { offeringId, studentId } },
    create: {
      offeringId,
      studentId,
      ...(participacao !== undefined && { participacao }),
      ...(comportamento !== undefined && { comportamento }),
      gradeOverride: gradeOverride ?? null,
    },
    update: {
      ...(participacao !== undefined && { participacao }),
      ...(comportamento !== undefined && { comportamento }),
      ...(gradeOverride !== undefined && { gradeOverride }),
    },
  });
  return NextResponse.json(upserted);
}
