import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { CreateSchoolSchema } from "@/lib/schemas";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const schools = await prisma.school.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json(schools);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = CreateSchoolSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
  }

  const { name } = parsed.data;
  const normalizedName = name.trim();

  const existing = await prisma.school.findUnique({ where: { name: normalizedName } });
  if (existing) {
    return NextResponse.json(existing, { status: 200 });
  }

  const school = await prisma.school.create({ data: { name: normalizedName } });
  return NextResponse.json(school, { status: 201 });
}
