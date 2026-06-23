import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { DisciplineSchema } from "@/lib/schemas";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const discipline = await prisma.discipline.findUnique({
    where: { id, userId: session.user.id },
    include: {
      offerings: {
        include: {
          class: { select: { id: true, code: true, entryYear: true } },
        },
      },
    },
  });
  if (!discipline) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(discipline);
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = DisciplineSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
  }

  const { id } = await params;
  const updated = await prisma.discipline.update({
    where: { id, userId: session.user.id },
    data: { name: parsed.data.name },
  });
  return NextResponse.json(updated);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  await prisma.discipline.delete({ where: { id, userId: session.user.id } });
  return NextResponse.json({ success: true });
}
