"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { toast } from "sonner";
import { useData } from "@/hooks/useData";

interface GradeData { studentId: string; grade: number; }
interface AssessmentData { id: string; name: string; maxGrade: number; weight: number; date: string | null; grades: GradeData[]; }
interface StudentActivityData { studentId: string; delivered: boolean; }
interface ActivityData { id: string; name: string; studentActivities: StudentActivityData[]; }
interface AttitudinalData { studentId: string; participacao: boolean; comportamento: boolean; gradeOverride: number | null; }
interface OccurrenceData { studentId: string; type: { severity: string }; }

interface OfferingData {
  id: string;
  discipline: { id: string; name: string };
  assessments: AssessmentData[];
  activities: ActivityData[];
  attitudinalGrades: AttitudinalData[];
  occurrences: OccurrenceData[];
}

interface StudentGradesResponse {
  student: { id: string; name: string; classId: string };
  offerings: OfferingData[];
}

function calcAvgAval(assessments: AssessmentData[]): number | null {
  let weightedSum = 0, totalWeight = 0;
  for (const a of assessments) {
    const g = a.grades[0];
    if (g !== undefined) { weightedSum += g.grade * a.weight; totalWeight += a.weight; }
  }
  return totalWeight === 0 ? null : weightedSum / totalWeight;
}

function calcActivityRate(activities: ActivityData[]): number | null {
  if (activities.length === 0) return null;
  const delivered = activities.filter((a) => a.studentActivities[0]?.delivered).length;
  return Math.round((delivered / activities.length) * 100);
}

function calcAttitudinal(attitudinalGrades: AttitudinalData[], occurrences: OccurrenceData[]): number {
  const record = attitudinalGrades[0];
  if (record?.gradeOverride !== null && record?.gradeOverride !== undefined) return record.gradeOverride;
  let grade = 10;
  if (!(record?.participacao ?? true)) grade -= 2;
  if (!(record?.comportamento ?? true)) grade -= 2.5;
  for (const occ of occurrences) {
    grade -= occ.type.severity === "GRAVE" ? 2 : occ.type.severity === "MEDIA" ? 1.5 : 1;
  }
  return Math.max(0, grade);
}

function calcFinalAvg(avgAval: number | null, activityRate: number | null, attitudinal: number): number {
  const notaAtiv = activityRate !== null ? activityRate / 10 : null;
  const count = (avgAval !== null ? 1 : 0) + (notaAtiv !== null ? 1 : 0) + 1;
  const sum = (avgAval ?? 0) + (notaAtiv ?? 0) + attitudinal;
  return count > 0 ? sum / count : 0;
}

function GradeChip({ value, max = 10 }: { value: number | null; max?: number }) {
  if (value === null) return <span className="text-muted-foreground">—</span>;
  const pct = value / max;
  const color = pct >= 0.8 ? "bg-green-100 text-green-800" : pct >= 0.6 ? "bg-yellow-100 text-yellow-800" : "bg-red-100 text-red-800";
  return <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium ${color}`}>{value.toFixed(1)}</span>;
}

function StatusBadge({ avg }: { avg: number }) {
  return avg >= 6
    ? <Badge className="bg-green-100 text-green-800 border-green-200 hover:bg-green-100">Aprovado</Badge>
    : <Badge className="bg-red-100 text-red-800 border-red-200 hover:bg-red-100">Em risco</Badge>;
}

function OfferingCard({ offering }: { offering: OfferingData }) {
  const avgAval = calcAvgAval(offering.assessments);
  const actRate = calcActivityRate(offering.activities);
  const attitudinal = calcAttitudinal(offering.attitudinalGrades, offering.occurrences);
  const finalAvg = calcFinalAvg(avgAval, actRate, attitudinal);

  const deliveredCount = offering.activities.filter((a) => a.studentActivities[0]?.delivered).length;

  return (
    <AccordionItem value={offering.id} className="border rounded-lg px-4 mb-2 last:mb-0">
      <AccordionTrigger className="hover:no-underline">
        <div className="flex items-center gap-3 text-left">
          <span className="font-semibold">{offering.discipline.name}</span>
          <StatusBadge avg={finalAvg} />
          <span className="text-muted-foreground text-sm">Média final: <strong>{finalAvg.toFixed(1)}</strong></span>
        </div>
      </AccordionTrigger>
      <AccordionContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground mb-1">Avaliações</p>
            <p className="text-lg font-bold">{avgAval !== null ? avgAval.toFixed(1) : "—"}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground mb-1">Atividades</p>
            <p className="text-lg font-bold">
              {actRate !== null ? `${(actRate / 10).toFixed(1)} (${deliveredCount}/${offering.activities.length})` : "—"}
            </p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground mb-1">Atitudinal</p>
            <p className="text-lg font-bold">{attitudinal.toFixed(1)}</p>
          </div>
        </div>

        {offering.assessments.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-muted-foreground text-xs uppercase">
                  <th className="text-left py-2 pr-4">Avaliação</th>
                  <th className="text-center py-2 px-2">Nota</th>
                  <th className="text-center py-2 px-2">Máx.</th>
                  <th className="text-center py-2 px-2">Peso</th>
                  <th className="text-left py-2 pl-4">Data</th>
                </tr>
              </thead>
              <tbody>
                {offering.assessments.map((a) => {
                  const grade = a.grades[0]?.grade ?? null;
                  return (
                    <tr key={a.id} className="border-b last:border-0">
                      <td className="py-2 pr-4">{a.name}</td>
                      <td className="py-2 px-2 text-center"><GradeChip value={grade} max={a.maxGrade} /></td>
                      <td className="py-2 px-2 text-center text-muted-foreground">{a.maxGrade}</td>
                      <td className="py-2 px-2 text-center text-muted-foreground">{a.weight}</td>
                      <td className="py-2 pl-4 text-muted-foreground">
                        {a.date ? new Date(a.date).toLocaleDateString("pt-BR") : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {offering.assessments.length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhuma avaliação cadastrada nesta disciplina.</p>
        )}
      </AccordionContent>
    </AccordionItem>
  );
}

export default function HistoricoAlunoPage() {
  const { students, classes, isLoading: isLoadingData } = useData();

  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [data, setData] = useState<StudentGradesResponse | null>(null);
  const [isFetching, setIsFetching] = useState(false);

  const filteredStudents = useMemo(
    () => selectedClassId ? students.filter((s) => s.classId === selectedClassId) : [],
    [students, selectedClassId]
  );

  const fetchGrades = useCallback(async (studentId: string) => {
    setIsFetching(true);
    try {
      const res = await fetch(`/api/students/${studentId}/grades`);
      if (!res.ok) throw new Error();
      setData(await res.json() as StudentGradesResponse);
    } catch {
      toast.error("Não foi possível carregar o histórico do aluno");
      setData(null);
    } finally {
      setIsFetching(false);
    }
  }, []);

  useEffect(() => {
    setSelectedStudentId("");
    setData(null);
  }, [selectedClassId]);

  useEffect(() => {
    if (selectedStudentId) void fetchGrades(selectedStudentId);
    else setData(null);
  }, [selectedStudentId, fetchGrades]);

  const offeringStats = useMemo(() => {
    if (!data) return [];
    return data.offerings.map((o) => {
      const avgAval = calcAvgAval(o.assessments);
      const actRate = calcActivityRate(o.activities);
      const attitudinal = calcAttitudinal(o.attitudinalGrades, o.occurrences);
      return calcFinalAvg(avgAval, actRate, attitudinal);
    });
  }, [data]);

  const summaryStats = useMemo(() => {
    if (!data || offeringStats.length === 0) return null;
    const total = data.offerings.length;
    const approved = offeringStats.filter((avg) => avg >= 6).length;
    const overallAvg = offeringStats.reduce((s, v) => s + v, 0) / offeringStats.length;
    return { total, approved, atRisk: total - approved, overallAvg };
  }, [data, offeringStats]);

  const sortedClasses = useMemo(() => [...classes].sort((a, b) => a.name.localeCompare(b.name)), [classes]);

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Histórico do Aluno</h1>
        <p className="text-muted-foreground text-sm mt-1">Visualize todas as notas de um aluno em todas as disciplinas da turma.</p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Turma</Label>
              <Select
                value={selectedClassId}
                onValueChange={setSelectedClassId}
                disabled={isLoadingData}
              >
                <SelectTrigger>
                  <SelectValue placeholder={isLoadingData ? "Carregando..." : "Selecione uma turma"} />
                </SelectTrigger>
                <SelectContent>
                  {sortedClasses.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Aluno</Label>
              <Select
                value={selectedStudentId}
                onValueChange={setSelectedStudentId}
                disabled={!selectedClassId || filteredStudents.length === 0}
              >
                <SelectTrigger>
                  <SelectValue placeholder={
                    !selectedClassId ? "Selecione uma turma primeiro" :
                    filteredStudents.length === 0 ? "Nenhum aluno nesta turma" :
                    "Selecione um aluno"
                  } />
                </SelectTrigger>
                <SelectContent>
                  {filteredStudents.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {isFetching && (
        <p className="text-muted-foreground text-sm text-center py-8">Carregando histórico...</p>
      )}

      {!isFetching && data && summaryStats && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Disciplinas</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{summaryStats.total}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Média Geral</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{summaryStats.overallAvg.toFixed(1)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Aprovado em</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-green-600">{summaryStats.approved}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Em risco em</CardTitle>
              </CardHeader>
              <CardContent>
                <p className={`text-2xl font-bold ${summaryStats.atRisk > 0 ? "text-red-600" : "text-muted-foreground"}`}>
                  {summaryStats.atRisk}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Notas por Disciplina — {data.student.name}</CardTitle>
            </CardHeader>
            <CardContent>
              {data.offerings.length === 0 ? (
                <p className="text-muted-foreground text-sm">Nenhuma disciplina ofertada para esta turma.</p>
              ) : (
                <Accordion type="multiple" className="w-full">
                  {data.offerings.map((o) => (
                    <OfferingCard key={o.id} offering={o} />
                  ))}
                </Accordion>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {!isFetching && !selectedStudentId && (
        <p className="text-muted-foreground text-sm text-center py-8">
          Selecione uma turma e um aluno para ver o histórico de notas.
        </p>
      )}
    </div>
  );
}
