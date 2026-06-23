import { z } from "zod";

const str = z.string().min(1, "Campo obrigatório");
const isoDate = z.string().refine((v) => !isNaN(Date.parse(v)), "Data inválida");
const hexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Cor deve ser hex (#RRGGBB)");
const severity = z.enum(["BAIXA", "MEDIA", "ALTA"]);

export const RegisterSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(8, "Senha deve ter ao menos 8 caracteres"),
});

export const ChangePasswordSchema = z.object({
  currentPassword: str,
  newPassword: z.string().min(8, "Senha deve ter ao menos 8 caracteres"),
});

export const VerifyPasswordSchema = z.object({
  password: str,
});

export const SelectSchoolSchema = z.object({
  schoolId: str,
});

export const CreateSchoolSchema = z.object({
  name: z.string().min(3, "Nome deve ter ao menos 3 caracteres").max(100, "Nome muito longo"),
});

export const OccurrenceSchema = z.object({
  studentId: str,
  classId: str,
  typeId: str,
  offeringId: z.string().optional(),
  description: z.string().optional(),
  date: isoDate,
});

export const UpdateOccurrenceSchema = z.object({
  studentId: str,
  classId: str,
  typeId: str,
  description: z.string().optional(),
  date: isoDate,
});

export const AssessmentSchema = z.object({
  offeringId: str,
  name: str,
  maxGrade: z.number().positive("maxGrade deve ser positivo").optional(),
  weight: z.number().positive("weight deve ser positivo").optional(),
  date: isoDate.optional(),
});

export const UpdateAssessmentSchema = z.object({
  name: str,
  maxGrade: z.number().positive("maxGrade deve ser positivo"),
  weight: z.number().positive("weight deve ser positivo"),
  date: isoDate.nullable().optional(),
});

export const ActivitySchema = z.object({
  offeringId: str,
  name: str,
  dueDate: isoDate.optional(),
});

export const UpdateActivitySchema = z.object({
  name: str,
  dueDate: isoDate.nullable().optional(),
});

export const GradeSchema = z.object({
  assessmentId: str,
  studentId: str,
  grade: z.number().min(0, "Nota não pode ser negativa"),
});

export const OccurrenceTypeSchema = z.object({
  name: str,
  color: hexColor,
  severity: severity.optional(),
});

export const ClassSchema = z.object({
  code: str,
  entryYear: z.number().int().min(2000, "Ano inválido").max(2100, "Ano inválido"),
});

export const DisciplineSchema = z.object({
  name: str,
});

export const StudentSchema = z.object({
  name: str,
  registrationNumber: z.string().optional(),
  classId: str,
});

export const UpdateStudentSchema = z.object({
  name: str,
  registrationNumber: z.string().nullable().optional(),
  classId: str,
});

export const OfferingSchema = z.object({
  disciplineId: str,
  classId: str,
});

export const AttitudinalGradeSchema = z.object({
  offeringId: str,
  studentId: str,
  participacao: z.boolean().optional(),
  comportamento: z.boolean().optional(),
  gradeOverride: z.number().nullable().optional(),
});

export const StudentActivitySchema = z.object({
  activityId: str,
  studentId: str,
  delivered: z.boolean(),
  notes: z.string().nullable().optional(),
});
