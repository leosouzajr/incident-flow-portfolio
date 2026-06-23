import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { updates } = await request.json() as {
    updates: { activityId: string; studentId: string; delivered: boolean }[];
  };

  if (!Array.isArray(updates) || updates.length === 0) {
    return NextResponse.json({ success: true });
  }

  const activityIds = [...new Set(updates.map((u) => u.activityId))];
  const validActivities = await prisma.activity.findMany({
    where: { id: { in: activityIds }, offering: { class: { userId: session.user.id } } },
    select: { id: true },
  });
  if (validActivities.length !== activityIds.length) {
    return NextResponse.json({ error: "Recurso não encontrado" }, { status: 404 });
  }

  await Promise.all(
    updates.map((u) =>
      prisma.studentActivity.upsert({
        where: { activityId_studentId: { activityId: u.activityId, studentId: u.studentId } },
        update: { delivered: u.delivered },
        create: { activityId: u.activityId, studentId: u.studentId, delivered: u.delivered },
      })
    )
  );

  return NextResponse.json({ success: true });
}
