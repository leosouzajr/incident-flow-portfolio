"use client";

import { useState, useEffect, useCallback, useMemo, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { toast } from "sonner";
import { Plus, Trash2, ClipboardList, Loader2, Upload, Download, FileSpreadsheet, AlertCircle, CheckCircle2, ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react";
import * as XLSX from "xlsx";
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
} from "recharts";
import type { BarShapeProps } from "recharts";

interface OfferingOption {
  id: string;
  discipline: { name: string };
  class: { name: string };
}

interface GradeData {
  assessmentId: string;
  studentId: string;
  grade: number;
}

interface AssessmentData {
  id: string;
  name: string;
  maxGrade: number;
  weight: number;
  grades: GradeData[];
}

interface StudentData {
  id: string;
  name: string;
}

interface OfferingDetail {
  id: string;
  class: { students: StudentData[] };
  assessments: AssessmentData[];
}

interface ParsedGradeRow {
  studentId: string;
  studentName: string;
  grade: number | null;
  error?: string;
}

const RANGES = [
  { label: "0–4",  min: 0,   max: 4,      color: "#ef4444" },
  { label: "4–6",  min: 4,   max: 6,      color: "#f97316" },
  { label: "6–8",  min: 6,   max: 8,      color: "#eab308" },
  { label: "8–10", min: 8,   max: 10.001, color: "#22c55e" },
];

const ASSESSMENT_COLORS = [
  "#3b82f6", "#22c55e", "#a855f7", "#f97316", "#ef4444",
  "#06b6d4", "#eab308", "#ec4899", "#84cc16", "#6366f1",
];

function SearchParamsHandler({ onNewAction }: { onNewAction: () => void }) {
  const searchParams = useSearchParams();
  useEffect(() => {
    if (searchParams.get("action") === "new") onNewAction();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);
  return null;
}

export default function AvaliacoesPage() {
  const [offerings, setOfferings] = useState<OfferingOption[]>([]);
  const [offeringId, setOfferingId] = useState("");
  const [offering, setOffering] = useState<OfferingDetail | null>(null);
  const [isLoadingOfferings, setIsLoadingOfferings] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  // Assessment dialog
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [form, setForm] = useState({ name: "", maxGrade: "10", weight: "1", date: "" });
  const [dialogOfferingId, setDialogOfferingId] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Grade input buffer
  const [gradeInputs, setGradeInputs] = useState<Record<string, string>>({});

  // Chart / table state
  const [selectedRange, setSelectedRange] = useState<string | null>(null);
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"name" | "grade">("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  // Batch import dialog
  const [isBatchOpen, setIsBatchOpen] = useState(false);
  const [batchForm, setBatchForm] = useState({ name: "", maxGrade: "10", weight: "1", date: "" });
  const [parsedRows, setParsedRows] = useState<ParsedGradeRow[]>([]);
  const [isBatchSaving, setIsBatchSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSelectedRange(null);
    setSelectedAssessmentId(null);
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
    setGradeInputs({});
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

  const gradeKey = (assessmentId: string, studentId: string) => `${assessmentId}__${studentId}`;

  const getGradeValue = (assessment: AssessmentData, studentId: string): string => {
    const key = gradeKey(assessment.id, studentId);
    if (key in gradeInputs) return gradeInputs[key];
    const grade = assessment.grades.find((g) => g.studentId === studentId);
    return grade !== undefined ? String(grade.grade) : "";
  };

  const handleGradeBlur = async (assessmentId: string, studentId: string) => {
    const key = gradeKey(assessmentId, studentId);
    const raw = gradeInputs[key];
    if (raw === undefined || raw === "") return;
    const grade = parseFloat(raw);
    if (isNaN(grade)) return;
    try {
      const res = await fetch("/api/grades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assessmentId, studentId, grade }),
      });
      if (!res.ok) throw new Error();
      setOffering((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          assessments: prev.assessments.map((a) =>
            a.id === assessmentId
              ? {
                  ...a,
                  grades: a.grades.some((g) => g.studentId === studentId)
                    ? a.grades.map((g) => g.studentId === studentId ? { ...g, grade } : g)
                    : [...a.grades, { assessmentId, studentId, grade }],
                }
              : a
          ),
        };
      });
      setGradeInputs((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    } catch {
      toast.error("Não foi possível salvar a nota");
    }
  };

  const calcAverage = (student: StudentData, assessments: AssessmentData[]): number | null => {
    let weightedSum = 0, totalWeight = 0;
    for (const a of assessments) {
      const g = a.grades.find((gr) => gr.studentId === student.id);
      if (g !== undefined) { weightedSum += g.grade * a.weight; totalWeight += a.weight; }
    }
    return totalWeight === 0 ? null : weightedSum / totalWeight;
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetOfferingId = offeringId || dialogOfferingId;
    if (!form.name.trim()) { toast.error("Informe o nome"); return; }
    if (!targetOfferingId) { toast.error("Selecione uma oferta"); return; }
    setIsSaving(true);
    try {
      const res = await fetch("/api/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offeringId: targetOfferingId,
          name: form.name,
          maxGrade: parseFloat(form.maxGrade) || 10,
          weight: parseFloat(form.weight) || 1,
          date: form.date || undefined,
        }),
      });
      if (!res.ok) throw new Error();
      toast.success("Avaliação criada");
      setIsDialogOpen(false);
      setForm({ name: "", maxGrade: "10", weight: "1", date: "" });
      if (!offeringId && dialogOfferingId) setOfferingId(dialogOfferingId);
      await fetchDetail(targetOfferingId);
    } catch {
      toast.error("Não foi possível criar a avaliação");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await fetch(`/api/assessments/${deleteId}`, { method: "DELETE" });
      toast.success("Avaliação excluída");
      await fetchDetail(offeringId);
    } catch {
      toast.error("Não foi possível excluir");
    } finally {
      setDeleteId(null);
    }
  };

  // ── Batch import ──────────────────────────────────────────────────────────

  const students = useMemo(() => offering?.class.students ?? [], [offering]);
  const assessments = useMemo(() => offering?.assessments ?? [], [offering]);

  const handleDownloadTemplate = () => {
    const currentStudents = offering?.class.students ?? [];
    if (currentStudents.length === 0) { toast.error("Nenhum aluno na turma"); return; }

    const sheetName = batchForm.name.trim() || "Avaliação";
    const maxGrade = parseFloat(batchForm.maxGrade) || 10;

    const rows: (string | number)[][] = [
      ["ID", "Aluno", `Nota (0–${maxGrade})`],
      ...currentStudents
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((s) => [s.id, s.name, ""]),
    ];

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = [{ hidden: true }, { wch: 36 }, { wch: 18 }];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Notas");
    XLSX.writeFile(wb, `modelo_${sheetName.replace(/\s+/g, "_")}.xlsx`);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const maxGrade = parseFloat(batchForm.maxGrade) || 10;
    const currentStudents = offering?.class.students ?? [];
    const studentMap = new Map(currentStudents.map((s) => [s.id, s.name]));

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = new Uint8Array(ev.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: "array" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rawRows = XLSX.utils.sheet_to_json<(string | number)[]>(ws, { header: 1 });

        // skip header row (index 0)
        const dataRows = rawRows.slice(1).filter((row) => row.length >= 2);
        const parsed: ParsedGradeRow[] = dataRows.map((row) => {
          const studentId = String(row[0] ?? "").trim();
          const studentName = studentMap.get(studentId) ?? String(row[1] ?? "").trim();
          const rawGrade = row[2];
          const grade = rawGrade !== "" && rawGrade !== undefined && rawGrade !== null
            ? Number(rawGrade)
            : null;

          let error: string | undefined;
          if (!studentMap.has(studentId)) error = "Aluno não encontrado nesta turma";
          else if (grade === null) error = undefined; // empty = skip
          else if (isNaN(grade)) error = "Nota inválida";
          else if (grade < 0 || grade > maxGrade) error = `Nota fora do intervalo (0–${maxGrade})`;

          return { studentId, studentName, grade, error };
        });

        setParsedRows(parsed);
      } catch {
        toast.error("Não foi possível ler o arquivo. Verifique o formato.");
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleBatchImport = async () => {
    if (!batchForm.name.trim()) { toast.error("Informe o nome da avaliação"); return; }
    if (!offeringId) { toast.error("Selecione uma oferta"); return; }

    const validRows = parsedRows.filter((r) => !r.error && r.grade !== null);
    if (validRows.length === 0) { toast.error("Nenhuma nota válida para importar"); return; }

    setIsBatchSaving(true);
    try {
      // 1. Create assessment
      const aRes = await fetch("/api/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offeringId,
          name: batchForm.name,
          maxGrade: parseFloat(batchForm.maxGrade) || 10,
          weight: parseFloat(batchForm.weight) || 1,
          date: batchForm.date || undefined,
        }),
      });
      if (!aRes.ok) throw new Error("Não foi possível criar a avaliação");
      const assessment = await aRes.json() as { id: string };

      // 2. Save grades in batch
      const gRes = await fetch("/api/grades/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assessmentId: assessment.id,
          grades: validRows.map((r) => ({ studentId: r.studentId, grade: r.grade as number })),
        }),
      });
      if (!gRes.ok) throw new Error("Não foi possível salvar as notas");

      toast.success(`Avaliação criada com ${validRows.length} nota${validRows.length !== 1 ? "s" : ""} importada${validRows.length !== 1 ? "s" : ""}`);
      setIsBatchOpen(false);
      setBatchForm({ name: "", maxGrade: "10", weight: "1", date: "" });
      setParsedRows([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
      await fetchDetail(offeringId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao importar");
    } finally {
      setIsBatchSaving(false);
    }
  };

  const closeBatchDialog = () => {
    setIsBatchOpen(false);
    setBatchForm({ name: "", maxGrade: "10", weight: "1", date: "" });
    setParsedRows([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // ── Chart data ────────────────────────────────────────────────────────────

  const sortedStudents = useMemo(
    () => [...students].sort((a, b) => a.name.localeCompare(b.name)),
    [students]
  );

  const activeAssessment = useMemo(
    () => (selectedAssessmentId ? assessments.find((a) => a.id === selectedAssessmentId) ?? null : null),
    [selectedAssessmentId, assessments]
  );

  const activeAssessments = useMemo(
    () => (activeAssessment ? [activeAssessment] : assessments),
    [activeAssessment, assessments]
  );

  const studentStats = useMemo(() => {
    return sortedStudents.map((student) => {
      let avg: number | null;
      if (activeAssessment) {
        const g = activeAssessment.grades.find((gr) => gr.studentId === student.id);
        avg = g !== undefined ? g.grade : null;
      } else {
        avg = calcAverage(student, assessments);
      }
      return { student, avg };
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortedStudents, assessments, activeAssessment]);

  const chartMaxGrade = activeAssessment?.maxGrade ?? 10;

  const histogramData = useMemo(() => {
    const maxG = activeAssessment?.maxGrade ?? 10;
    const normalize = (v: number) => (maxG === 10 ? v : (v / maxG) * 10);
    return RANGES.map((r) => ({
      label: r.label,
      color: r.color,
      count: studentStats.filter((s) => {
        if (s.avg === null) return false;
        const v = normalize(s.avg);
        return v >= r.min && v < r.max;
      }).length,
    }));
  }, [studentStats, activeAssessment]);

  const filteredStudentStats = useMemo(() => {
    if (!selectedRange) return studentStats;
    const range = RANGES.find((r) => r.label === selectedRange);
    if (!range) return studentStats;
    return studentStats.filter((s) => s.avg !== null && s.avg >= range.min && s.avg < range.max);
  }, [studentStats, selectedRange]);

  const sortedFilteredStats = useMemo(() => {
    return [...filteredStudentStats].sort((a, b) => {
      const cmp =
        sortBy === "name"
          ? a.student.name.localeCompare(b.student.name)
          : (a.avg ?? -1) - (b.avg ?? -1);
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [filteredStudentStats, sortBy, sortDir]);

  const handleTableSort = (col: "name" | "grade") => {
    if (sortBy === col) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortBy(col); setSortDir("asc"); }
  };

  const avgBarData = useMemo(() => {
    const maxG = activeAssessment?.maxGrade ?? 10;
    const normalize = (v: number) => (maxG === 10 ? v : (v / maxG) * 10);
    return studentStats.map(({ student, avg }) => {
      const normalized = avg !== null ? normalize(avg) : null;
      const range = normalized !== null ? RANGES.find((r) => normalized >= r.min && normalized < r.max) : null;
      return {
        name: student.name.split(" ")[0],
        media: avg !== null ? parseFloat(avg.toFixed(2)) : 0,
        color: range?.color ?? "#94a3b8",
        faded: selectedRange !== null && (normalized === null || range?.label !== selectedRange),
      };
    });
  }, [studentStats, selectedRange, activeAssessment]);

  const groupedBarData = useMemo(() => {
    return sortedStudents.map((student) => {
      const entry: Record<string, string | number> = { name: student.name.split(" ")[0] };
      for (const a of activeAssessments) {
        const g = a.grades.find((gr) => gr.studentId === student.id);
        entry[a.name] = g !== undefined ? parseFloat(g.grade.toFixed(2)) : 0;
      }
      return entry;
    });
  }, [sortedStudents, activeAssessments]);

  const showCharts = offering !== null && students.length > 0 && assessments.length > 0;

  const batchRowsWithErrors = parsedRows.filter((r) => r.error);
  const batchRowsValid = parsedRows.filter((r) => !r.error && r.grade !== null);

  return (
    <div className="space-y-6">
      <Suspense fallback={null}>
        <SearchParamsHandler onNewAction={() => { setForm({ name: "", maxGrade: "10", weight: "1", date: "" }); setDialogOfferingId(""); setIsDialogOpen(true); }} />
      </Suspense>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Avaliações</h2>
          <p className="text-muted-foreground">Notas de provas e avaliações por oferta</p>
        </div>
        {offeringId && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setIsBatchOpen(true)} className="gap-2 h-10">
              <FileSpreadsheet className="h-4 w-4" />
              Importar em Lote
            </Button>
            <Button onClick={() => setIsDialogOpen(true)} className="gap-2 h-10">
              <Plus className="h-4 w-4" />
              Nova Avaliação
            </Button>
          </div>
        )}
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
            <ClipboardList className="h-10 w-10 mx-auto text-muted-foreground" />
            <p className="text-muted-foreground">Selecione uma oferta para ver as avaliações</p>
          </CardContent>
        </Card>
      ) : isLoadingDetail ? (
        <Card><CardContent className="py-8"><p className="text-muted-foreground">Carregando...</p></CardContent></Card>
      ) : (
        <Tabs defaultValue="tabela">
          <TabsList>
            <TabsTrigger value="tabela">Tabela</TabsTrigger>
            <TabsTrigger value="graficos" disabled={!showCharts}>Gráficos</TabsTrigger>
          </TabsList>

          {/* ── Aba Tabela ── */}
          <TabsContent value="tabela" className="mt-4">
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-[400px] w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="sticky left-0 bg-card z-10 min-w-30 md:min-w-40 px-4 py-3 text-left font-medium text-muted-foreground">
                        Aluno
                      </th>
                      {assessments.map((a) => (
                        <th key={a.id} className="min-w-24 px-3 py-3 text-center font-medium text-muted-foreground">
                          <div className="flex flex-col items-center gap-1">
                            <span className="text-xs leading-tight">{a.name}</span>
                            <span className="text-xs text-muted-foreground/70">peso {a.weight}</span>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                              onClick={() => setDeleteId(a.id)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </th>
                      ))}
                      <th className="min-w-20 px-3 py-3 text-center font-medium text-muted-foreground">Média</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.length === 0 && (
                      <tr>
                        <td colSpan={assessments.length + 2} className="px-4 py-8 text-center text-muted-foreground">
                          {assessments.length === 0 ? "Nenhuma avaliação cadastrada." : "Nenhum aluno nesta turma."}
                        </td>
                      </tr>
                    )}
                    {students.map((student) => {
                      const avg = calcAverage(student, assessments);
                      return (
                        <tr key={student.id} className="border-b last:border-0 hover:bg-muted/30">
                          <td className="sticky left-0 bg-card z-10 min-w-30 md:min-w-40 px-4 py-2 font-medium">{student.name}</td>
                          {assessments.map((a) => (
                            <td key={a.id} className="px-3 py-2 text-center">
                              <Input
                                type="number"
                                min="0"
                                max={a.maxGrade}
                                step="0.1"
                                inputMode="decimal"
                                className="w-16 min-w-16 text-center text-sm h-10 mx-auto"
                                value={getGradeValue(a, student.id)}
                                onChange={(e) =>
                                  setGradeInputs((prev) => ({ ...prev, [gradeKey(a.id, student.id)]: e.target.value }))
                                }
                                onBlur={() => void handleGradeBlur(a.id, student.id)}
                              />
                            </td>
                          ))}
                          <td className="px-3 py-2 text-center font-medium">
                            {avg !== null ? avg.toFixed(1) : "-"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          </TabsContent>

          {/* ── Aba Gráficos ── */}
          <TabsContent value="graficos" className="mt-4 space-y-4">
            {showCharts && (
              <>
                <div className="flex items-center gap-3">
                  <Label className="shrink-0 text-sm">Avaliação:</Label>
                  <Select
                    value={selectedAssessmentId ?? "all"}
                    onValueChange={(v) => {
                      setSelectedAssessmentId(v === "all" ? null : v);
                      setSelectedRange(null);
                    }}
                  >
                    <SelectTrigger className="w-56">
                      <SelectValue placeholder="Todas as avaliações" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas as avaliações</SelectItem>
                      {assessments.map((a) => (
                        <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      {activeAssessment
                        ? `Distribuição de notas — ${activeAssessment.name}`
                        : "Distribuição de médias ponderadas"}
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

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">
                      {activeAssessment ? `Notas — ${activeAssessment.name}` : "Média ponderada por aluno"}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <BarChart
                        width={Math.max(sortedStudents.length * 56, 300)}
                        height={220}
                        data={avgBarData}
                        margin={{ top: 4, right: 16, left: 0, bottom: 4 }}
                      >
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis domain={[0, chartMaxGrade]} tick={{ fontSize: 12 }} />
                        <Tooltip formatter={(value) => [value, activeAssessment ? "Nota" : "Média"]} />
                        <ReferenceLine y={chartMaxGrade * 0.6} stroke="#ef4444" strokeDasharray="3 3" />
                        <Bar
                          dataKey="media"
                          name="Média"
                          radius={[4, 4, 0, 0]}
                          shape={(props: BarShapeProps) => {
                            const d = props as BarShapeProps & { color: string; faded: boolean };
                            return <Rectangle {...props} fill={d.color} opacity={d.faded ? 0.3 : 1} />;
                          }}
                        />
                      </BarChart>
                    </div>
                  </CardContent>
                </Card>

                {activeAssessments.length > 0 && !activeAssessment && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Notas por avaliação</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="overflow-x-auto">
                        <BarChart
                          width={Math.max(sortedStudents.length * (activeAssessments.length * 20 + 16), 300)}
                          height={240}
                          data={groupedBarData}
                          margin={{ top: 4, right: 16, left: 0, bottom: 4 }}
                        >
                          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                          <YAxis domain={[0, 10]} tick={{ fontSize: 12 }} />
                          <Tooltip />
                          <Legend />
                          <ReferenceLine y={6} stroke="#ef4444" strokeDasharray="3 3" />
                          {activeAssessments.map((a, i) => (
                            <Bar
                              key={a.id}
                              dataKey={a.name}
                              fill={ASSESSMENT_COLORS[i % ASSESSMENT_COLORS.length]}
                              radius={[4, 4, 0, 0]}
                            />
                          ))}
                        </BarChart>
                      </div>
                    </CardContent>
                  </Card>
                )}

                <div>
                  <p className="text-sm text-muted-foreground mb-2">
                    {selectedRange
                      ? `Exibindo ${activeAssessment ? "notas" : "médias"} entre ${selectedRange} (${sortedFilteredStats.length} aluno${sortedFilteredStats.length !== 1 ? "s" : ""})`
                      : `Todos os alunos (${studentStats.length} aluno${studentStats.length !== 1 ? "s" : ""})`}
                  </p>
                  <Card className="overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="min-w-[360px] w-full text-sm">
                        <thead>
                          <tr className="border-b">
                            <th
                              className="sticky left-0 bg-card z-10 px-4 py-3 text-left font-medium text-muted-foreground cursor-pointer select-none hover:text-foreground"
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
                            {activeAssessments.map((a) => (
                              <th key={a.id} className="px-3 py-3 text-center font-medium text-muted-foreground whitespace-nowrap text-xs">
                                {a.name}
                              </th>
                            ))}
                            {!activeAssessment && (
                              <th
                                className="px-3 py-3 text-center font-medium text-muted-foreground cursor-pointer select-none hover:text-foreground"
                                onClick={() => handleTableSort("grade")}
                              >
                                <span className="inline-flex items-center justify-center gap-1">
                                  Média
                                  {sortBy === "grade" ? (
                                    sortDir === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                                  ) : (
                                    <ChevronsUpDown className="h-3 w-3 opacity-40" />
                                  )}
                                </span>
                              </th>
                            )}
                            {activeAssessment && (
                              <th
                                className="px-3 py-3 text-center font-medium text-muted-foreground cursor-pointer select-none hover:text-foreground"
                                onClick={() => handleTableSort("grade")}
                              >
                                <span className="inline-flex items-center justify-center gap-1">
                                  Nota
                                  {sortBy === "grade" ? (
                                    sortDir === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                                  ) : (
                                    <ChevronsUpDown className="h-3 w-3 opacity-40" />
                                  )}
                                </span>
                              </th>
                            )}
                          </tr>
                        </thead>
                        <tbody>
                          {sortedFilteredStats.map(({ student, avg }) => (
                            <tr key={student.id} className="border-b last:border-0 hover:bg-muted/30">
                              <td className="sticky left-0 bg-card z-10 px-4 py-2 font-medium">{student.name}</td>
                              {activeAssessments.map((a) => {
                                const g = a.grades.find((gr) => gr.studentId === student.id);
                                return (
                                  <td key={a.id} className="px-3 py-2 text-center text-xs sm:text-sm">
                                    {g !== undefined ? g.grade.toFixed(1) : "-"}
                                  </td>
                                );
                              })}
                              <td className="px-3 py-2 text-center font-semibold text-xs sm:text-sm">
                                {avg !== null ? avg.toFixed(1) : "-"}
                              </td>
                            </tr>
                          ))}
                          {sortedFilteredStats.length === 0 && (
                            <tr>
                              <td colSpan={activeAssessments.length + 2} className="px-4 py-8 text-center text-muted-foreground">
                                Nenhum aluno nesta faixa.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                </div>
              </>
            )}
          </TabsContent>
        </Tabs>
      )}

      {/* ── Dialog: Nova Avaliação ── */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova Avaliação</DialogTitle>
            <DialogDescription>Preencha os dados da avaliação</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { void handleCreate(e); }} className="space-y-4">
            {!offeringId && (
              <div className="space-y-2">
                <Label htmlFor="aval-offering">Oferta *</Label>
                <Select value={dialogOfferingId} onValueChange={setDialogOfferingId} disabled={isLoadingOfferings}>
                  <SelectTrigger id="aval-offering">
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
            )}
            <div className="space-y-2">
              <Label htmlFor="aval-name">Nome *</Label>
              <Input id="aval-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex: Prova 1, Trabalho Final..." />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="aval-max">Nota máxima</Label>
                <Input id="aval-max" type="number" min="0" step="0.1" inputMode="decimal" value={form.maxGrade} onChange={(e) => setForm({ ...form, maxGrade: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="aval-weight">Peso</Label>
                <Input id="aval-weight" type="number" min="0" step="0.1" inputMode="decimal" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="aval-date">Data (opcional)</Label>
              <Input id="aval-date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} disabled={isSaving}>Cancelar</Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                Criar
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Dialog: Importar em Lote ── */}
      <Dialog open={isBatchOpen} onOpenChange={(open) => { if (!open) closeBatchDialog(); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Importar Avaliação em Lote</DialogTitle>
            <DialogDescription>
              Preencha os dados, baixe o modelo, insira as notas e faça o upload.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            {/* 1 – Dados da avaliação */}
            <div className="space-y-3">
              <p className="text-sm font-medium">1. Dados da avaliação</p>
              <div className="space-y-2">
                <Label htmlFor="batch-name">Nome *</Label>
                <Input
                  id="batch-name"
                  value={batchForm.name}
                  onChange={(e) => setBatchForm({ ...batchForm, name: e.target.value })}
                  placeholder="Ex: Prova 1, Trabalho Final..."
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="batch-max">Nota máxima</Label>
                  <Input
                    id="batch-max"
                    type="number"
                    min="0"
                    step="0.1"
                    inputMode="decimal"
                    value={batchForm.maxGrade}
                    onChange={(e) => { setBatchForm({ ...batchForm, maxGrade: e.target.value }); setParsedRows([]); if (fileInputRef.current) fileInputRef.current.value = ""; }}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="batch-weight">Peso</Label>
                  <Input
                    id="batch-weight"
                    type="number"
                    min="0"
                    step="0.1"
                    inputMode="decimal"
                    value={batchForm.weight}
                    onChange={(e) => setBatchForm({ ...batchForm, weight: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="batch-date">Data (opcional)</Label>
                <Input
                  id="batch-date"
                  type="date"
                  value={batchForm.date}
                  onChange={(e) => setBatchForm({ ...batchForm, date: e.target.value })}
                />
              </div>
            </div>

            {/* 2 – Baixar modelo */}
            <div className="space-y-2">
              <p className="text-sm font-medium">2. Baixe o modelo e preencha as notas</p>
              <Button
                type="button"
                variant="outline"
                className="gap-2"
                onClick={handleDownloadTemplate}
                disabled={!offeringId || students.length === 0}
              >
                <Download className="h-4 w-4" />
                Baixar Modelo (.xlsx)
              </Button>
              <p className="text-xs text-muted-foreground">
                O arquivo já vem com os nomes dos alunos. Preencha a coluna <strong>Nota</strong> e salve.
              </p>
            </div>

            {/* 3 – Upload */}
            <div className="space-y-2">
              <p className="text-sm font-medium">3. Envie o arquivo preenchido</p>
              <label
                htmlFor="batch-file"
                className="flex items-center gap-3 cursor-pointer rounded-md border border-dashed px-4 py-3 text-sm text-muted-foreground hover:bg-muted/30 transition-colors"
              >
                <Upload className="h-4 w-4 shrink-0" />
                <span>Clique para selecionar o arquivo .xlsx</span>
                <input
                  id="batch-file"
                  type="file"
                  accept=".xlsx,.xls"
                  className="sr-only"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                />
              </label>
            </div>

            {/* 4 – Preview */}
            {parsedRows.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium flex items-center gap-2">
                  4. Prévia das notas
                  <span className="text-xs font-normal text-muted-foreground">
                    ({batchRowsValid.length} válida{batchRowsValid.length !== 1 ? "s" : ""}
                    {batchRowsWithErrors.length > 0 && `, ${batchRowsWithErrors.length} com erro`})
                  </span>
                </p>
                <div className="rounded-md border overflow-hidden max-h-56 overflow-y-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium text-muted-foreground">Aluno</th>
                        <th className="px-3 py-2 text-center font-medium text-muted-foreground">Nota</th>
                        <th className="px-3 py-2 text-left font-medium text-muted-foreground">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsedRows.map((row, i) => (
                        <tr key={i} className="border-t">
                          <td className="px-3 py-1.5">{row.studentName || row.studentId}</td>
                          <td className="px-3 py-1.5 text-center">
                            {row.grade !== null ? row.grade : <span className="text-muted-foreground">—</span>}
                          </td>
                          <td className="px-3 py-1.5">
                            {row.error ? (
                              <span className="flex items-center gap-1 text-destructive">
                                <AlertCircle className="h-3 w-3" />
                                {row.error}
                              </span>
                            ) : row.grade === null ? (
                              <span className="text-muted-foreground">Sem nota</span>
                            ) : (
                              <span className="flex items-center gap-1 text-green-600">
                                <CheckCircle2 className="h-3 w-3" />
                                Ok
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex gap-2 justify-end pt-1">
              <Button type="button" variant="outline" onClick={closeBatchDialog} disabled={isBatchSaving}>
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={() => { void handleBatchImport(); }}
                disabled={isBatchSaving || batchRowsValid.length === 0}
              >
                {isBatchSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                Importar {batchRowsValid.length > 0 ? `(${batchRowsValid.length})` : ""}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
        onConfirm={() => { void handleDelete(); }}
        title="Excluir avaliação"
        description="Tem certeza? Todas as notas serão removidas."
      />
    </div>
  );
}
