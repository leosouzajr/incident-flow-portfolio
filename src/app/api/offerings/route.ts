import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { OfferingSchema } from "@/lib/schemas";

function classDisplayName(code: string, entryYear: number): string {
  const sy = new Date().getFullYear() - entryYear + 1;
  const label = sy >= 1 && sy <= 3 ? `${sy}º ano` : sy < 1 ? "Pré-ingresso" : "Egresso";
  return `${label} - ${code} ${String(entryYear).slice(-2)}-${String(entryYear + 2).slice(-2)}`;
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const offerings = await prisma.offering.findMany({
    where: { class: { userId: session.user.id } },
    include: {
      discipline: { select: { id: true, name: true } },
      class: { select: { id: true, code: true, entryYear: true } },
    },
    orderBy: { discipline: { name: "asc" } },
  });

  const result = offerings.map((o) => ({
    ...o,
    class: { ...o.class, name: classDisplayName(o.class.code, o.class.entryYear) },
  }));

  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = OfferingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
  }
  const { disciplineId, classId } = parsed.data;

  const [cls, discipline] = await Promise.all([
    prisma.class.findUnique({ where: { id: classId, userId: session.user.id } }),
    prisma.discipline.findUnique({ where: { id: disciplineId, userId: session.user.id } }),
  ]);
  if (!cls || !discipline) return NextResponse.json({ error: "Recurso não encontrado" }, { status: 404 });

  try {
    const created = await prisma.offering.create({
      data: { disciplineId, classId },
      include: {
        discipline: { select: { id: true, name: true } },
        class: { select: { id: true, code: true, entryYear: true } },
      },
    });
    return NextResponse.json(
      { ...created, class: { ...created.class, name: classDisplayName(created.class.code, created.class.entryYear) } },
      { status: 201 }
    );
  } catch (error: unknown) {
    if (
      typeof error === "object" && error !== null && "code" in error &&
      (error as { code: string }).code === "P2002"
    ) {
      return NextResponse.json({ error: "Esta disciplina já está vinculada a esta turma" }, { status: 409 });
    }
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
