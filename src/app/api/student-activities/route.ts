import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { StudentActivitySchema } from "@/lib/schemas";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = StudentActivitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
  }
  const { activityId, studentId, delivered, notes } = parsed.data;

  const result = await prisma.studentActivity.upsert({
    where: { activityId_studentId: { activityId, studentId } },
    update: { delivered, ...(notes !== undefined && { notes }) },
    create: { activityId, studentId, delivered, notes: notes ?? null },
  });
  return NextResponse.json(result);
}
