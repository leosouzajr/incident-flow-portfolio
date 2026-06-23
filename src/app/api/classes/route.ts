import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ClassSchema } from "@/lib/schemas";

function classDisplayName(code: string, entryYear: number): string {
  const sy = new Date().getFullYear() - entryYear + 1;
  const label = sy >= 1 && sy <= 3 ? `${sy}º ano` : sy < 1 ? "Pré-ingresso" : "Egresso";
  return `${label} - ${code} ${String(entryYear).slice(-2)}-${String(entryYear + 2).slice(-2)}`;
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const classes = await prisma.class.findMany({
    where: { userId: session.user.id },
    orderBy: [{ entryYear: "asc" }, { code: "asc" }],
  });
  return NextResponse.json(classes.map((c) => ({ ...c, name: classDisplayName(c.code, c.entryYear) })));
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = ClassSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
  }
  const { code, entryYear } = parsed.data;

  const created = await prisma.class.create({ data: { code: code.toUpperCase(), entryYear, userId: session.user.id } });
  return NextResponse.json({ ...created, name: classDisplayName(created.code, created.entryYear) }, { status: 201 });
}
