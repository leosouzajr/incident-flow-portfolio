import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AssessmentSchema } from "@/lib/schemas";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const assessments = await prisma.assessment.findMany({
    where: { offering: { class: { userId: session.user.id } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(assessments);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = AssessmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
  }
  const { offeringId, name, maxGrade, weight, date } = parsed.data;

  const created = await prisma.assessment.create({
    data: {
      offeringId,
      name,
      maxGrade: maxGrade ?? 10,
      weight: weight ?? 1,
      date: date ? new Date(date) : null,
    },
    include: { grades: true },
  });
  return NextResponse.json(created, { status: 201 });
}
