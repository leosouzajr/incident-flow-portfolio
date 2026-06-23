import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const offering = await prisma.offering.findUnique({
    where: { id, class: { userId: session.user.id } },
    include: {
      discipline: { select: { id: true, name: true } },
      class: {
        include: {
          students: { orderBy: { name: "asc" } },
        },
      },
      assessments: { include: { grades: true }, orderBy: { createdAt: "asc" } },
      activities: { include: { studentActivities: true }, orderBy: { createdAt: "asc" } },
      occurrences: { include: { type: { select: { name: true, color: true, severity: true } } }, orderBy: { date: "desc" } },
      attitudinalGrades: true,
    },
  });
  if (!offering) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(offering);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  await prisma.offering.delete({ where: { id, class: { userId: session.user.id } } });
  return NextResponse.json({ success: true });
}
