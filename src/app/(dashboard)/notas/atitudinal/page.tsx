"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { ClipboardList, AlertCircle } from "lucide-react";

interface OfferingOption {
  id: string;
  discipline: { name: string };
  class: { name: string };
}

interface StudentData { id: string; name: string; }
interface OccurrenceData {
  id: string; studentId: string; date: string;
  description: string | null;
  type: { name: string; color: string; severity: string };
}
interface AttitudinalGradeData {
  studentId: string; participacao: boolean; comportamento: boolean; gradeOverride: number | null;
}
interface OfferingDetail {
  id: string;
  class: { students: StudentData[] };
  occurrences: OccurrenceData[];
  attitudinalGrades: AttitudinalGradeData[];
}

export default function AtitudinalPage() {
  const [offerings, setOfferings] = useState<OfferingOption[]>([]);
  const [offeringId, setOfferingId] = useState("");
  const [offering, setOffering] = useState<OfferingDetail | null>(null);
  const [isLoadingOfferings, setIsLoadingOfferings] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [attitudinalInputs, setAttitudinalInputs] = useState<Record<string, string>>({});
  const [occurrenceModalStudent, setOccurrenceModalStudent] = useState<StudentData | null>(null);

  useEffect(() => {
    void fetch("/api/offerings")
      .then((r) => r.json())
      .then((data: OfferingOption[]) => setOfferings(data))
      .catch(() => toast.error("Não foi possível carregar as ofertas"))
      .finally(() => setIsLoadingOfferings(false));
  }, []);

  const fetchDetail = useCallback(async (id: string) => {
    setIsLoadingDetail(true);
    setAttitudinalInputs({});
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

  const calcBaseGrade = (studentId: string): number => {
    if (!offering) return 10;
    const record = offering.attitudinalGrades.find((g) => g.studentId === studentId);
    let grade = 10;
    if (!(record?.participacao ?? true)) grade -= 2;
    if (!(record?.comportamento ?? true)) grade -= 2.5;
    for (const occ of offering.occurrences) {
      if (occ.studentId !== studentId) continue;
      grade -= occ.type.severity === "GRAVE" ? 2 : 1;
    }
    return Math.max(0, grade);
  };

  const getFinalGrade = (studentId: string): number => {
    const record = offering?.attitudinalGrades.find((g) => g.studentId === studentId);
    if (record?.gradeOverride !== null && record?.gradeOverride !== undefined) return record.gradeOverride;
    return calcBaseGrade(studentId);
  };

  const getInputValue = (studentId: string): string => {
    if (studentId in attitudinalInputs) return attitudinalInputs[studentId];
    return String(getFinalGrade(studentId));
  };

  const handleBlur = async (studentId: string) => {
    if (!(studentId in attitudinalInputs)) return;
    const gradeOverride = parseFloat(attitudinalInputs[studentId]);
    if (isNaN(gradeOverride)) return;
    try {
      const res = await fetch("/api/attitudinal-grades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offeringId, studentId, gradeOverride }),
      });
      if (!res.ok) throw new Error();
      await fetchDetail(offeringId);
    } catch {
      toast.error("Não foi possível salvar a nota");
    }
  };

  const handleToggle = async (studentId: string, field: "participacao" | "comportamento", value: boolean) => {
    setOffering((prev) => {
      if (!prev) return prev;
      const exists = prev.attitudinalGrades.find((g) => g.studentId === studentId);
      const updated = exists
        ? prev.attitudinalGrades.map((g) => g.studentId === studentId ? { ...g, [field]: value } : g)
        : [...prev.attitudinalGrades, { studentId, participacao: true, comportamento: true, gradeOverride: null, [field]: value }];
      return { ...prev, attitudinalGrades: updated };
    });
    try {
      const res = await fetch("/api/attitudinal-grades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offeringId, studentId, [field]: value }),
      });
      if (!res.ok) throw new Error();
    } catch {
      toast.error("Não foi possível salvar");
      await fetchDetail(offeringId);
    }
  };

  const students = offering?.class.students ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Atitudinal</h2>
        <p className="text-muted-foreground">Participação, comportamento e nota atitudinal por oferta</p>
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
            <p className="text-muted-foreground">Selecione uma oferta para ver as notas atitudinais</p>
          </CardContent>
        </Card>
      ) : isLoadingDetail ? (
        <Card><CardContent className="py-8"><p className="text-muted-foreground">Carregando...</p></CardContent></Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-[520px] w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="sticky left-0 bg-card z-10 w-[120px] max-w-[120px] md:w-[160px] md:max-w-[160px] px-4 py-3 text-left font-medium text-muted-foreground">Aluno</th>
                  <th className="px-4 py-3 text-center font-medium text-muted-foreground">Participação</th>
                  <th className="px-4 py-3 text-center font-medium text-muted-foreground">Comportamento</th>
                  <th className="px-4 py-3 text-center font-medium text-muted-foreground">Ocorrências</th>
                  <th className="px-4 py-3 text-center font-medium text-muted-foreground">Nota Atitudinal</th>
                </tr>
              </thead>
              <tbody>
                {[...students].sort((a, b) => a.name.localeCompare(b.name)).map((student) => {
                  const record = offering?.attitudinalGrades.find((g) => g.studentId === student.id);
                  const participacao = record?.participacao ?? true;
                  const comportamento = record?.comportamento ?? true;
                  const studentOccs = offering?.occurrences.filter((o) => o.studentId === student.id) ?? [];
                  return (
                    <tr key={student.id} className="border-b last:border-0 hover:bg-muted/30">
                      <td className="sticky left-0 bg-card z-10 w-[120px] max-w-[120px] md:w-[160px] md:max-w-[160px] px-4 py-3 font-medium break-words">{student.name}</td>
                      <td className="px-4 py-3 text-center">
                        <Checkbox checked={participacao} onCheckedChange={(v) => void handleToggle(student.id, "participacao", !!v)} className="h-5 w-5" />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Checkbox checked={comportamento} onCheckedChange={(v) => void handleToggle(student.id, "comportamento", !!v)} className="h-5 w-5" />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button onClick={() => setOccurrenceModalStudent(student)} className="inline-flex items-center gap-1 cursor-pointer">
                          <Badge variant={studentOccs.length > 0 ? "destructive" : "outline"}>{studentOccs.length}</Badge>
                        </button>
                      </td>
                      <td className="px-4 py-2 text-center">
                        <Input
                          type="number" min="0" max="10" step="0.1" inputMode="decimal"
                          className="w-16 text-center text-sm h-10 mx-auto"
                          value={getInputValue(student.id)}
                          onChange={(e) => setAttitudinalInputs((prev) => ({ ...prev, [student.id]: e.target.value }))}
                          onBlur={() => void handleBlur(student.id)}
                        />
                      </td>
                    </tr>
                  );
                })}
                {students.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Nenhum aluno nesta turma.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Dialog open={!!occurrenceModalStudent} onOpenChange={(open) => { if (!open) setOccurrenceModalStudent(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              Ocorrências — {occurrenceModalStudent?.name}
            </DialogTitle>
            <DialogDescription>Ocorrências vinculadas a esta oferta</DialogDescription>
          </DialogHeader>
          {(() => {
            const occs = offering?.occurrences.filter((o) => o.studentId === occurrenceModalStudent?.id) ?? [];
            if (occs.length === 0) return <p className="text-center text-muted-foreground py-4">Nenhuma ocorrência nesta disciplina.</p>;
            return (
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {occs.map((occ) => (
                  <div key={occ.id} className="rounded-lg border p-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <Badge className={occ.type.color}>{occ.type.name}</Badge>
                      <span className="text-xs text-muted-foreground">{new Date(occ.date).toLocaleDateString("pt-BR")}</span>
                    </div>
                    {occ.description && <p className="text-sm text-muted-foreground">{occ.description}</p>}
                  </div>
                ))}
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
