import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { OccurrenceSchema } from "@/lib/schemas";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const schoolId = session.user.schoolId;
  if (!schoolId) return NextResponse.json({ error: "Escola não selecionada" }, { status: 403 });

  const occurrences = await prisma.occurrence.findMany({
    where: { schoolId },
    orderBy: { date: "desc" },
    include: {
      student: true,
      class: true,
      type: true,
      registeredBy: { select: { id: true, email: true } },
    },
  });
  return NextResponse.json(occurrences);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const schoolId = session.user.schoolId;
  if (!schoolId) return NextResponse.json({ error: "Escola não selecionada" }, { status: 403 });

  const body = await request.json();
  const parsed = OccurrenceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
  }
  const { studentId, classId, typeId, offeringId, description, date } = parsed.data;

  const created = await prisma.occurrence.create({
    data: {
      studentId,
      classId,
      typeId,
      offeringId: offeringId ?? null,
      description,
      date: new Date(date),
      schoolId,
      registeredById: session.user.id,
    },
    include: {
      student: true,
      class: true,
      type: true,
      registeredBy: { select: { id: true, email: true } },
    },
  });
  return NextResponse.json(created, { status: 201 });
}
