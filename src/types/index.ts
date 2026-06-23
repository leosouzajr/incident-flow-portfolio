export interface Student {
  id: string;
  name: string;
  classId: string;
  registrationNumber?: string | null;
  createdAt: string;
}

export interface Class {
  id: string;
  code: string;
  entryYear: number;
  name: string; // computed display: "1º ano - RDC 26-28"
  createdAt: string;
}

export type OccurrenceType = string;

export interface OccurrenceTypeDefinition {
  id: string;
  name: string;
  color: string;
  severity: "LEVE" | "MEDIA" | "GRAVE";
  createdAt: string;
}

export interface Occurrence {
  id: string;
  studentId: string;
  classId: string;
  typeId: string;
  offeringId?: string | null;
  description?: string;
  date: string;
  createdAt: string;
}

export interface OccurrenceSummary {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  occurrenceCount: number;
}

export interface Discipline {
  id: string;
  name: string;
  createdAt: string;
}

export interface Offering {
  id: string;
  disciplineId: string;
  classId: string;
  disciplineName?: string;
  className?: string;
  createdAt: string;
}

export interface Assessment {
  id: string;
  offeringId: string;
  name: string;
  maxGrade: number;
  weight: number;
  date?: string | null;
  createdAt: string;
}

export interface StudentGrade {
  id: string;
  assessmentId: string;
  studentId: string;
  grade: number;
}

export interface Activity {
  id: string;
  offeringId: string;
  name: string;
  dueDate?: string | null;
  createdAt: string;
}

export interface StudentActivity {
  id: string;
  activityId: string;
  studentId: string;
  delivered: boolean;
  notes?: string | null;
}
