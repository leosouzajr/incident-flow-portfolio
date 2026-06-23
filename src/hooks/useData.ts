"use client";

import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Class, Occurrence, OccurrenceTypeDefinition, Student } from "@/types";

// ── helpers ──────────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Erro desconhecido" }));
    throw new Error(err.error ?? "Erro na requisição");
  }
  return res.json();
}

// ── DB row types returned by Prisma (camelCase via Prisma mapping) ────────────

type DbClass = {
  id: string;
  code: string;
  entryYear: number;
  createdAt: string;
};

function formatClassName(code: string, entryYear: number): string {
  const currentYear = new Date().getFullYear();
  const schoolYear = currentYear - entryYear + 1;
  const yearLabel =
    schoolYear >= 1 && schoolYear <= 3
      ? `${schoolYear}º ano`
      : schoolYear < 1
        ? "Pré-ingresso"
        : "Egresso";
  const entryYY = String(entryYear).slice(-2);
  const exitYY = String(entryYear + 2).slice(-2);
  return `${yearLabel} - ${code} ${entryYY}-${exitYY}`;
}

type DbStudent = {
  id: string;
  name: string;
  classId: string;
  registrationNumber: string;
  createdAt: string;
};

type DbOccurrenceType = {
  id: string;
  name: string;
  color: string;
  severity: "LEVE" | "MEDIA" | "GRAVE";
  createdAt: string;
};

type DbOccurrence = {
  id: string;
  studentId: string;
  classId: string;
  typeId: string;
  offeringId: string | null;
  description: string | null;
  date: string;
  createdAt: string;
};

// ── payload types ─────────────────────────────────────────────────────────────

type StudentPayload = Omit<Student, "id" | "createdAt">;
type ClassPayload = { code: string; entryYear: number };
type OccurrenceTypePayload = Omit<OccurrenceTypeDefinition, "id" | "createdAt">;
type OccurrencePayload = Omit<Occurrence, "id" | "createdAt"> & { createdAt?: string };

// ── mappers ───────────────────────────────────────────────────────────────────

const mapClass = (row: DbClass): Class => ({
  id: row.id,
  code: row.code,
  entryYear: row.entryYear,
  name: formatClassName(row.code, row.entryYear),
  createdAt: row.createdAt,
});

const mapStudent = (row: DbStudent): Student => ({
  id: row.id,
  name: row.name,
  classId: row.classId,
  registrationNumber: row.registrationNumber,
  createdAt: row.createdAt,
});

const mapOccurrenceType = (row: DbOccurrenceType): OccurrenceTypeDefinition => ({
  id: row.id,
  name: row.name,
  color: row.color,
  severity: row.severity,
  createdAt: row.createdAt,
});

const mapOccurrence = (row: DbOccurrence): Occurrence => ({
  id: row.id,
  studentId: row.studentId,
  classId: row.classId,
  typeId: row.typeId,
  offeringId: row.offeringId,
  description: row.description ?? undefined,
  date: row.date,
  createdAt: row.createdAt,
});

// ── hook ──────────────────────────────────────────────────────────────────────

export function useData() {
  const qc = useQueryClient();

  // ── Classes ────────────────────────────────────────────────────────────────

  const classesQuery = useQuery({
    queryKey: ["classes"],
    queryFn: () => apiFetch<DbClass[]>("/api/classes").then((r) => r.map(mapClass)),
  });

  const createClass = useMutation({
    mutationFn: (data: ClassPayload) =>
      apiFetch<DbClass>("/api/classes", { method: "POST", body: JSON.stringify(data) }).then(mapClass),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["classes"] }),
  });

  const updateClass = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<ClassPayload> }) =>
      apiFetch<DbClass>(`/api/classes/${id}`, { method: "PUT", body: JSON.stringify(data) }).then(mapClass),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["classes"] }),
  });

  const deleteClass = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/classes/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["classes"] }),
  });

  // ── Students ───────────────────────────────────────────────────────────────

  const studentsQuery = useQuery({
    queryKey: ["students"],
    queryFn: () => apiFetch<DbStudent[]>("/api/students").then((r) => r.map(mapStudent)),
  });

  const createStudent = useMutation({
    mutationFn: (data: StudentPayload) =>
      apiFetch<DbStudent>("/api/students", { method: "POST", body: JSON.stringify(data) }).then(mapStudent),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["students"] }),
  });

  const updateStudent = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<StudentPayload> }) =>
      apiFetch<DbStudent>(`/api/students/${id}`, { method: "PUT", body: JSON.stringify(data) }).then(mapStudent),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["students"] }),
  });

  const deleteStudent = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/students/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["students"] }),
  });

  // ── Occurrence Types ───────────────────────────────────────────────────────

  const occurrenceTypesQuery = useQuery({
    queryKey: ["occurrence-types"],
    queryFn: () =>
      apiFetch<DbOccurrenceType[]>("/api/occurrence-types").then((r) => r.map(mapOccurrenceType)),
  });

  const createOccurrenceType = useMutation({
    mutationFn: (data: OccurrenceTypePayload) =>
      apiFetch<DbOccurrenceType>("/api/occurrence-types", { method: "POST", body: JSON.stringify(data) }).then(mapOccurrenceType),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["occurrence-types"] }),
  });

  const updateOccurrenceType = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<OccurrenceTypePayload> }) =>
      apiFetch<DbOccurrenceType>(`/api/occurrence-types/${id}`, { method: "PUT", body: JSON.stringify(data) }).then(mapOccurrenceType),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["occurrence-types"] }),
  });

  const deleteOccurrenceType = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/occurrence-types/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["occurrence-types"] }),
  });

  // ── Occurrences ────────────────────────────────────────────────────────────

  const occurrencesQuery = useQuery({
    queryKey: ["occurrences"],
    queryFn: () =>
      apiFetch<DbOccurrence[]>("/api/occurrences").then((r) => r.map(mapOccurrence)),
  });

  const createOccurrence = useMutation({
    mutationFn: (data: OccurrencePayload) =>
      apiFetch<DbOccurrence>("/api/occurrences", { method: "POST", body: JSON.stringify(data) }).then(mapOccurrence),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["occurrences"] }),
  });

  const updateOccurrence = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<OccurrencePayload> }) =>
      apiFetch<DbOccurrence>(`/api/occurrences/${id}`, { method: "PUT", body: JSON.stringify(data) }).then(mapOccurrence),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["occurrences"] }),
  });

  const deleteOccurrence = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/occurrences/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["occurrences"] }),
  });

  // ── loading / error helpers ────────────────────────────────────────────────

  const isLoading = useMemo(
    () =>
      classesQuery.isLoading ||
      studentsQuery.isLoading ||
      occurrenceTypesQuery.isLoading ||
      occurrencesQuery.isLoading,
    [classesQuery.isLoading, studentsQuery.isLoading, occurrenceTypesQuery.isLoading, occurrencesQuery.isLoading]
  );

  const error = useMemo(
    () =>
      classesQuery.error?.message ||
      studentsQuery.error?.message ||
      occurrenceTypesQuery.error?.message ||
      occurrencesQuery.error?.message ||
      null,
    [classesQuery.error, studentsQuery.error, occurrenceTypesQuery.error, occurrencesQuery.error]
  );

  const byName = (a: { name: string }, b: { name: string }) =>
    a.name.localeCompare(b.name, "pt-BR");

  return {
    // data (always alphabetical)
    classes: [...(classesQuery.data ?? [])].sort(byName),
    students: [...(studentsQuery.data ?? [])].sort(byName),
    occurrenceTypes: [...(occurrenceTypesQuery.data ?? [])].sort(byName),
    occurrences: occurrencesQuery.data ?? [],

    // mutations
    createClass: createClass.mutateAsync,
    updateClass: (id: string, data: Partial<ClassPayload>) => updateClass.mutateAsync({ id, data }),
    deleteClass: deleteClass.mutateAsync,

    createStudent: createStudent.mutateAsync,
    updateStudent: (id: string, data: Partial<StudentPayload>) => updateStudent.mutateAsync({ id, data }),
    deleteStudent: deleteStudent.mutateAsync,

    createOccurrenceType: createOccurrenceType.mutateAsync,
    updateOccurrenceType: (id: string, data: Partial<OccurrenceTypePayload>) =>
      updateOccurrenceType.mutateAsync({ id, data }),
    deleteOccurrenceType: deleteOccurrenceType.mutateAsync,

    createOccurrence: createOccurrence.mutateAsync,
    updateOccurrence: (id: string, data: Partial<OccurrencePayload>) =>
      updateOccurrence.mutateAsync({ id, data }),
    deleteOccurrence: deleteOccurrence.mutateAsync,

    isLoading,
    error,
  };
}
