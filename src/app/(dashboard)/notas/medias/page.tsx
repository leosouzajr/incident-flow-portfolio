"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { BarChart2, ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Rectangle,
  ReferenceLine,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
} from "recharts";
import type { BarShapeProps } from "recharts";

interface OfferingOption {
  id: string;
  discipline: { name: string };
  class: { name: string };
}

interface StudentData { id: string; name: string; }
interface GradeData { assessmentId: string; studentId: string; grade: number; }
interface AssessmentData { id: string; weight: number; grades: GradeData[]; }
interface StudentActivityData { studentId: string; delivered: boolean; }
interface ActivityData { id: string; studentActivities: StudentActivityData[]; }
interface AttitudinalGradeData { studentId: string; participacao: boolean; comportamento: boolean; gradeOverride: number | null; }
interface OccurrenceData { studentId: string; type: { severity: string }; }

interface OfferingDetail {
  id: string;
  class: { students: StudentData[] };
  assessments: AssessmentData[];
  activities: ActivityData[];
  attitudinalGrades: AttitudinalGradeData[];
  occurrences: OccurrenceData[];
}

const RANGES = [
  { label: "0–4",  min: 0,   max: 4,      color: "#ef4444" },
  { label: "4–6",  min: 4,   max: 6,      color: "#f97316" },
  { label: "6–8",  min: 6,   max: 8,      color: "#eab308" },
  { label: "8–10", min: 8,   max: 10.001, color: "#22c55e" },
];

export default function MediasPage() {
  const [offerings, setOfferings] = useState<OfferingOption[]>([]);
  const [offeringId, setOfferingId] = useState("");
  const [offering, setOffering] = useState<OfferingDetail | null>(null);
  const [isLoadingOfferings, setIsLoadingOfferings] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [selectedChartStudent, setSelectedChartStudent] = useState<string | null>(null);
  const [selectedRange, setSelectedRange] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"name" | "grade">("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  useEffect(() => {
    setSelectedRange(null);
    setSortBy("name");
    setSortDir("asc");
  }, [offeringId]);

  useEffect(() => {
    void fetch("/api/offerings")
      .then((r) => r.json())
      .then((data: OfferingOption[]) => setOfferings(data))
      .catch(() => toast.error("Não foi possível carregar as ofertas"))
      .finally(() => setIsLoadingOfferings(false));
  }, []);

  const fetchDetail = useCallback(async (id: string) => {
    setIsLoadingDetail(true);
    try {
      const res = await fetch(`/api/offerings/${id}`);
      if (!res.ok) throw new Error();
      setOffering(await res.json() as OfferingDetail);
    } catch {
      toast.error("Não foi possível carregar a oferta");
    } finally {
      setIsLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    if (offeringId) void fetchDetail(offeringId);
    else setOffering(null);
  }, [offeringId, fetchDetail]);

  const calcAvgAval = (studentId: string, assessments: AssessmentData[]): number | null => {
    let weightedSum = 0, totalWeight = 0;
    for (const a of assessments) {
      const g = a.grades.find((gr) => gr.studentId === studentId);
      if (g !== undefined) { weightedSum += g.grade * a.weight; totalWeight += a.weight; }
    }
    return totalWeight === 0 ? null : weightedSum / totalWeight;
  };

  const calcActivityRate = (studentId: string, activities: ActivityData[]): number => {
    if (activities.length === 0) return 0;
    const delivered = activities.filter((a) => a.studentActivities.find((sa) => sa.studentId === studentId)?.delivered).length;
    return Math.round((delivered / activities.length) * 100);
  };

  const calcAttitudinal = useCallback((studentId: string): number => {
    if (!offering) return 10;
    const record = offering.attitudinalGrades.find((g) => g.studentId === studentId);
    if (record?.gradeOverride !== null && record?.gradeOverride !== undefined) return record.gradeOverride;
    let grade = 10;
    if (!(record?.participacao ?? true)) grade -= 2;
    if (!(record?.comportamento ?? true)) grade -= 2.5;
    for (const occ of offering.occurrences) {
      if (occ.studentId !== studentId) continue;
      grade -= occ.type.severity === "GRAVE" ? 2 : occ.type.severity === "MEDIA" ? 1.5 : 1;
    }
    return Math.max(0, grade);
  }, [offering]);

  const students = useMemo(() => offering?.class.students ?? [], [offering]);
  const assessments = useMemo(() => offering?.assessments ?? [], [offering]);
  const activities = useMemo(() => offering?.activities ?? [], [offering]);

  const sortedStudents = useMemo(
    () => [...students].sort((a, b) => a.name.localeCompare(b.name)),
    [students]
  );

  const studentStats = useMemo(() => {
    return sortedStudents.map((student) => {
      const avgAval = calcAvgAval(student.id, assessments);
      const rate = calcActivityRate(student.id, activities);
      const notaAtiv = activities.length > 0 ? rate / 10 : null;
      const notaAtitudinal = calcAttitudinal(student.id);
      const finalAvg = ((avgAval ?? 0) + (notaAtiv ?? 0) + notaAtitudinal) / 3;
      return { student, avgAval, notaAtiv, notaAtitudinal, finalAvg };
    });
  }, [sortedStudents, assessments, activities, calcAttitudinal]);

  const histogramData = useMemo(() => {
    return RANGES.map((r) => ({
      label: r.label,
      color: r.color,
      count: studentStats.filter((s) => s.finalAvg >= r.min && s.finalAvg < r.max).length,
    }));
  }, [studentStats]);

  const filteredStudentStats = useMemo(() => {
    if (!selectedRange) return studentStats;
    const range = RANGES.find((r) => r.label === selectedRange);
    if (!range) return studentStats;
    return studentStats.filter((s) => s.finalAvg >= range.min && s.finalAvg < range.max);
  }, [studentStats, selectedRange]);

  const sortedFilteredStats = useMemo(() => {
    return [...filteredStudentStats].sort((a, b) => {
      const cmp =
        sortBy === "name"
          ? a.student.name.localeCompare(b.student.name)
          : a.finalAvg - b.finalAvg;
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [filteredStudentStats, sortBy, sortDir]);

  const handleTableSort = (col: "name" | "grade") => {
    if (sortBy === col) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortBy(col); setSortDir("asc"); }
  };

  const groupedBarData = useMemo(() => {
    return studentStats.map(({ student, avgAval, notaAtiv, notaAtitudinal }) => ({
      name: student.name.split(" ")[0],
      aval: parseFloat((avgAval ?? 0).toFixed(2)),
      ativ: parseFloat((notaAtiv ?? 0).toFixed(2)),
      atit: parseFloat(notaAtitudinal.toFixed(2)),
    }));
  }, [studentStats]);

  const selectedStudentData = useMemo(() => {
    if (!selectedChartStudent) return null;
    const found = studentStats.find((s) => s.student.id === selectedChartStudent);
    if (!found) return null;
    return {
      name: found.student.name,
      radarData: [
        { subject: "Avaliações", value: parseFloat((found.avgAval ?? 0).toFixed(2)) },
        { subject: "Atividades", value: parseFloat((found.notaAtiv ?? 0).toFixed(2)) },
        { subject: "Atitudinal", value: parseFloat(found.notaAtitudinal.toFixed(2)) },
      ],
    };
  }, [selectedChartStudent, studentStats]);

  const showCharts = offering !== null && students.length > 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Médias</h2>
        <p className="text-muted-foreground">Médias finais consolidadas por oferta</p>
      </div>

      <div className="flex items-center gap-3">
        <Label className="shrink-0">Oferta:</Label>
        <Select value={offeringId} onValueChange={setOfferingId} disabled={isLoadingOfferings}>
          <SelectTrigger className="w-64">
            <SelectValue placeholder="Selecione uma oferta" />
          </SelectTrigger>
          <SelectContent>
            {offerings.map((o) => (
              <SelectItem key={o.id} value={o.id}>
                {o.discipline.name} — {o.class.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!offeringId ? (
        <Card>
          <CardContent className="py-12 text-center space-y-2">
            <BarChart2 className="h-10 w-10 mx-auto text-muted-foreground" />
            <p className="text-muted-foreground">Selecione uma oferta para ver as médias</p>
          </CardContent>
        </Card>
      ) : isLoadingDetail ? (
        <Card><CardContent className="py-8"><p className="text-muted-foreground">Carregando...</p></CardContent></Card>
      ) : (
        <>
          {showCharts && (
            <div className="space-y-4">
              {/* Histogram */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    Distribuição de médias finais
                    {selectedRange && (
                      <span className="text-xs font-normal text-muted-foreground">
                        — faixa <strong>{selectedRange}</strong> selecionada
                        <button
                          className="ml-2 underline hover:text-foreground"
                          onClick={() => setSelectedRange(null)}
                        >
                          limpar
                        </button>
                      </span>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart
                      data={histogramData}
                      margin={{ top: 4, right: 16, left: 0, bottom: 4 }}
                      style={{ cursor: "pointer" }}
                    >
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(value) => [value, "Alunos"]} />
                      <Bar
                        dataKey="count"
                        name="Alunos"
                        radius={[4, 4, 0, 0]}
                        onClick={(data) => {
                          const label = (data as unknown as { label: string }).label;
                          setSelectedRange((prev) => (prev === label ? null : label));
                        }}
                        shape={(props: BarShapeProps) => {
                          const d = props as BarShapeProps & { color: string; label: string };
                          const isSelected = selectedRange === null || selectedRange === d.label;
                          return <Rectangle {...props} fill={d.color} opacity={isSelected ? 1 : 0.35} />;
                        }}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Grouped bar chart */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Componentes por aluno</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <BarChart
                      width={Math.max(studentStats.length * 72, 300)}
                      height={220}
                      data={groupedBarData}
                      margin={{ top: 4, right: 16, left: 0, bottom: 4 }}
                    >
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis domain={[0, 10]} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend />
                      <ReferenceLine y={6} stroke="#ef4444" strokeDasharray="3 3" />
                      <Bar dataKey="aval" name="Avaliações" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="ativ" name="Atividades" fill="#22c55e" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="atit" name="Atitudinal" fill="#a855f7" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Table label */}
          <p className="text-sm text-muted-foreground">
            {selectedRange
              ? `Exibindo médias entre ${selectedRange} (${sortedFilteredStats.length} aluno${sortedFilteredStats.length !== 1 ? "s" : ""})`
              : `Todas as médias (${studentStats.length} aluno${studentStats.length !== 1 ? "s" : ""})`}
          </p>

          {/* Table */}
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-[480px] w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th
                      className="sticky left-0 bg-card z-10 w-[120px] max-w-[120px] md:w-[160px] md:max-w-[160px] px-4 py-3 text-left font-medium text-muted-foreground cursor-pointer select-none hover:text-foreground"
                      onClick={() => handleTableSort("name")}
                    >
                      <span className="inline-flex items-center gap-1">
                        Aluno
                        {sortBy === "name" ? (
                          sortDir === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                        ) : (
                          <ChevronsUpDown className="h-3 w-3 opacity-40" />
                        )}
                      </span>
                    </th>
                    <th className="px-2 py-3 text-center font-medium text-muted-foreground whitespace-nowrap">
                      <span className="hidden sm:inline">Média Avaliações</span>
                      <span className="sm:hidden">Aval.</span>
                    </th>
                    <th className="px-2 py-3 text-center font-medium text-muted-foreground whitespace-nowrap">
                      <span className="hidden sm:inline">Nota Atividades</span>
                      <span className="sm:hidden">Ativ.</span>
                    </th>
                    <th className="px-2 py-3 text-center font-medium text-muted-foreground whitespace-nowrap">
                      <span className="hidden sm:inline">Nota Atitudinal</span>
                      <span className="sm:hidden">Atit.</span>
                    </th>
                    <th
                      className="px-2 py-3 text-center font-medium text-muted-foreground whitespace-nowrap cursor-pointer select-none hover:text-foreground"
                      onClick={() => handleTableSort("grade")}
                    >
                      <span className="inline-flex items-center justify-center gap-1">
                        <span className="hidden sm:inline">Média Final</span>
                        <span className="sm:hidden">Final</span>
                        {sortBy === "grade" ? (
                          sortDir === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                        ) : (
                          <ChevronsUpDown className="h-3 w-3 opacity-40" />
                        )}
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedFilteredStats.map(({ student, avgAval, notaAtiv, notaAtitudinal, finalAvg }) => (
                    <tr
                      key={student.id}
                      className="border-b last:border-0 hover:bg-muted/30 cursor-pointer"
                      onClick={() => setSelectedChartStudent(student.id)}
                    >
                      <td className="sticky left-0 bg-card z-10 w-[120px] max-w-[120px] md:w-[160px] md:max-w-[160px] px-4 py-2 font-medium break-words">{student.name}</td>
                      <td className="px-2 py-3 text-center text-xs sm:text-sm">{avgAval !== null ? avgAval.toFixed(1) : "-"}</td>
                      <td className="px-2 py-3 text-center text-xs sm:text-sm">{notaAtiv !== null ? notaAtiv.toFixed(1) : "-"}</td>
                      <td className="px-2 py-3 text-center text-xs sm:text-sm">{notaAtitudinal.toFixed(1)}</td>
                      <td className="px-2 py-3 text-center font-semibold text-xs sm:text-sm">{finalAvg.toFixed(1)}</td>
                    </tr>
                  ))}
                  {sortedFilteredStats.length === 0 && (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Nenhum aluno nesta faixa.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* Radar dialog */}
      <Dialog open={selectedChartStudent !== null} onOpenChange={(open) => { if (!open) setSelectedChartStudent(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedStudentData?.name ?? ""}</DialogTitle>
            <DialogDescription>Desempenho por componente</DialogDescription>
          </DialogHeader>
          {selectedStudentData && (
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart data={selectedStudentData.radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 13 }} />
                <Radar
                  dataKey="value"
                  fill="hsl(var(--primary))"
                  fillOpacity={0.4}
                  stroke="hsl(var(--primary))"
                />
              </RadarChart>
            </ResponsiveContainer>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
