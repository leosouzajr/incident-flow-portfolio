import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const school = await prisma.school.create({
    data: { name: "Escola Modelo Demonstração" },
  });

  const teacherPassword = await bcrypt.hash("demo12345", 12);
  const teacher = await prisma.user.create({
    data: {
      email: "professor.demo@example.com",
      password: teacherPassword,
      schoolId: school.id,
    },
  });

  const occurrenceTypes = await prisma.$transaction([
    prisma.occurrenceType.create({
      data: { name: "Atraso", color: "#f59e0b", severity: "BAIXA", schoolId: school.id },
    }),
    prisma.occurrenceType.create({
      data: { name: "Indisciplina", color: "#ef4444", severity: "MEDIA", schoolId: school.id },
    }),
    prisma.occurrenceType.create({
      data: { name: "Conduta Exemplar", color: "#22c55e", severity: "BAIXA", schoolId: school.id },
    }),
  ]);

  const turma = await prisma.class.create({
    data: {
      code: "9ºA-DEMO",
      entryYear: 2025,
      userId: teacher.id,
    },
  });

  const discipline = await prisma.discipline.create({
    data: { name: "Matemática", userId: teacher.id },
  });

  const offering = await prisma.offering.create({
    data: { disciplineId: discipline.id, classId: turma.id },
  });

  const studentNames = [
    "Ana Fictícia Silva",
    "Bruno Exemplo Souza",
    "Carla Demonstração Lima",
    "Diego Amostra Costa",
    "Elisa Modelo Pereira",
  ];

  const students = await Promise.all(
    studentNames.map((name, index) =>
      prisma.student.create({
        data: {
          name,
          registrationNumber: `2025${String(index + 1).padStart(4, "0")}`,
          classId: turma.id,
        },
      })
    )
  );

  await prisma.occurrence.create({
    data: {
      studentId: students[0].id,
      classId: turma.id,
      typeId: occurrenceTypes[0].id,
      offeringId: offering.id,
      schoolId: school.id,
      registeredById: teacher.id,
      description: "Ocorrência fictícia gerada pelo seed de demonstração.",
      date: new Date(),
    },
  });

  console.log("Seed de demonstração concluído.");
  console.log(`Login: professor.demo@example.com / senha: demo12345`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
