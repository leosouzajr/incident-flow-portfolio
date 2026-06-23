"use client";

import { useState, useEffect, useMemo } from "react";
import { useData } from "@/hooks/useData";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { DataTable } from "@/components/common/DataTable";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Plus, X, Loader2, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
interface OfferingOption {
  id: string;
  discipline: { name: string };
  classId: string;
}

interface OccurrenceRow {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  typeName: string;
  typeColor: string;
  disciplineName: string | null;
  date: string;
  description?: string;
}

export default function OccurrencesPage() {
  const { students, classes, occurrences, occurrenceTypes, isLoading, error, createOccurrence, deleteOccurrence } = useData();

  // ── filtros ──────────────────────────────────────────────────────────────
  const [searchName, setSearchName] = useState("");
  const [filterClass, setFilterClass] = useState<string>("all");
  const [filterDiscipline, setFilterDiscipline] = useState<string>("all");
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);

  // ── detalhes do aluno ─────────────────────────────────────────────────────
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);

  // ── modal nova ocorrência ─────────────────────────────────────────────────
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [offerings, setOfferings] = useState<OfferingOption[]>([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedStudentForm, setSelectedStudentForm] = useState("");
  const [occurrenceType, setOccurrenceType] = useState("");
  const [selectedOffering, setSelectedOffering] = useState("");
  const [description, setDescription] = useState("");
  const [customDate, setCustomDate] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [occurrenceToDelete, setOccurrenceToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetch("/api/offerings")
      .then((r) => r.json())
      .then((data: OfferingOption[]) => setOfferings(data))
      .catch(() => {/* silently ignore */});
  }, []);

  const filteredStudentsForm = selectedClass ? students.filter((s) => s.classId === selectedClass) : [];
  const filteredOfferings = offerings.filter((o) => o.classId === selectedClass);

  const resetForm = () => {
    setSelectedClass("");
    setSelectedStudentForm("");
    setOccurrenceType("");
    setSelectedOffering("");
    setDescription("");
    setCustomDate(false);
    setSelectedDate("");
  };

  const handleDeleteOccurrence = async () => {
    if (!occurrenceToDelete) return;
    setIsDeleting(true);
    try {
      await deleteOccurrence(occurrenceToDelete);
      toast.success("Ocorrência excluída com sucesso");
      setOccurrenceToDelete(null);
    } catch {
      toast.error("Não foi possível excluir a ocorrência.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleOpenForm = () => { resetForm(); setIsFormOpen(true); };
  const handleCloseForm = () => { setIsFormOpen(false); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass || !selectedStudentForm || !occurrenceType) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }
    setIsSaving(true);
    try {
      await createOccurrence({
        studentId: selectedStudentForm,
        classId: selectedClass,
        typeId: occurrenceType,
        offeringId: selectedOffering || undefined,
        description: description.trim() || undefined,
        date: customDate && selectedDate ? new Date(selectedDate).toISOString() : new Date().toISOString(),
      });
      const student = students.find((s) => s.id === selectedStudentForm);
      toast.success(`Ocorrência registrada para ${student?.name}`);
      setIsFormOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível registrar a ocorrência.");
    } finally {
      setIsSaving(false);
    }
  };

  // ── disciplinas únicas presentes nas ocorrências ──────────────────────────
  const disciplineOptions = useMemo(() => {
    const seen = new Map<string, string>();
    occurrences.forEach((occ) => {
      if (occ.offeringId) {
        const name = offerings.find((o) => o.id === occ.offeringId)?.discipline.name;
        if (name) seen.set(occ.offeringId, name);
      }
    });
    return Array.from(seen.entries()).map(([id, name]) => ({ id, name }));
  }, [occurrences, offerings]);

  // ── tabela individual por ocorrência ──────────────────────────────────────
  const filteredData = useMemo((): OccurrenceRow[] => {
    return occurrences
      .filter((occ) => {
        const student = students.find((s) => s.id === occ.studentId);
        if (!student) return false;
        const matchesName = searchName ? student.name.toLowerCase().includes(searchName.toLowerCase()) : true;
        const matchesClass = filterClass === "all" ? true : occ.classId === filterClass;
        const matchesDiscipline =
          filterDiscipline === "all" ? true :
          filterDiscipline === "none" ? !occ.offeringId :
          occ.offeringId === filterDiscipline;
        const occDate = new Date(occ.date);
        const matchesStart = startDate ? occDate >= startDate : true;
        const matchesEnd = endDate ? occDate <= endDate : true;
        return matchesName && matchesClass && matchesDiscipline && matchesStart && matchesEnd;
      })
      .map((occ) => {
        const student = students.find((s) => s.id === occ.studentId);
        const cls = classes.find((c) => c.id === occ.classId);
        const occType = occurrenceTypes.find((t) => t.id === occ.typeId);
        const discipline = occ.offeringId ? offerings.find((o) => o.id === occ.offeringId)?.discipline.name ?? null : null;
        return {
          id: occ.id,
          studentId: occ.studentId,
          studentName: student?.name ?? "—",
          className: cls?.name ?? "—",
          typeName: occType?.name ?? "—",
          typeColor: occType?.color ?? "bg-muted text-muted-foreground",
          disciplineName: discipline,
          date: occ.date,
          description: occ.description,
        };
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [occurrences, students, classes, occurrenceTypes, offerings, searchName, filterClass, filterDiscipline, startDate, endDate]);

  // ── detalhes do aluno selecionado ─────────────────────────────────────────
  const studentOccurrences = useMemo(() => {
    if (!selectedStudent) return [];
    return occurrences
      .filter((occ) => occ.studentId === selectedStudent)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [occurrences, selectedStudent]);

  const columns = [
    { header: "Aluno", accessor: (item: OccurrenceRow) => item.studentName },
    { header: "Turma", accessor: (item: OccurrenceRow) => item.className, className: "hidden md:table-cell" },
    {
      header: "Tipo",
      accessor: (item: OccurrenceRow) => <Badge className={item.typeColor}>{item.typeName}</Badge>,
      className: "hidden sm:table-cell",
    },
    {
      header: "Disciplina",
      accessor: (item: OccurrenceRow) => (
        <span className="text-sm text-muted-foreground">{item.disciplineName ?? "—"}</span>
      ),
      className: "hidden lg:table-cell",
    },
    {
      header: "Data",
      accessor: (item: OccurrenceRow) => format(new Date(item.date), "dd/MM/yyyy", { locale: ptBR }),
      className: "hidden md:table-cell whitespace-nowrap",
    },
    {
      header: "Ações",
      accessor: (item: OccurrenceRow) => (
        <Button size="sm" variant="outline" onClick={() => setSelectedStudent(item.studentId)}>
          Ver mais
        </Button>
      ),
      className: "text-right",
    },
  ];

  if (isLoading) {
    return (
      <Card>
        <CardHeader><CardTitle>Ocorrências</CardTitle></CardHeader>
        <CardContent><p className="text-muted-foreground">Carregando...</p></CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader><CardTitle>Ocorrências</CardTitle></CardHeader>
        <CardContent><p className="text-destructive">{error}</p></CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Ocorrências</h2>
          <p className="text-muted-foreground">Consulte e registre ocorrências disciplinares</p>
        </div>
        <Button onClick={handleOpenForm} className="gap-2 h-10">
          <Plus className="h-4 w-4" />
          Nova Ocorrência
        </Button>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-2">
              <Label htmlFor="search-name">Nome do Aluno</Label>
              <Input
                id="search-name"
                placeholder="Digite o nome..."
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="filter-class">Turma</Label>
              <Select value={filterClass} onValueChange={setFilterClass}>
                <SelectTrigger id="filter-class">
                  <SelectValue placeholder="Todas as turmas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as turmas</SelectItem>
                  {classes.map((cls) => (
                    <SelectItem key={cls.id} value={cls.id}>{cls.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="filter-discipline">Disciplina</Label>
              <Select value={filterDiscipline} onValueChange={setFilterDiscipline}>
                <SelectTrigger id="filter-discipline">
                  <SelectValue placeholder="Todas as disciplinas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as disciplinas</SelectItem>
                  <SelectItem value="none">Sem disciplina</SelectItem>
                  {disciplineOptions.map((d) => (
                    <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="start-date">Data Inicial</Label>
              <Input
                id="start-date"
                type="date"
                value={startDate ? startDate.toISOString().split("T")[0] : ""}
                onChange={(e) => setStartDate(e.target.value ? new Date(e.target.value) : undefined)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end-date">Data Final</Label>
              <Input
                id="end-date"
                type="date"
                value={endDate ? endDate.toISOString().split("T")[0] : ""}
                onChange={(e) => setEndDate(e.target.value ? new Date(e.target.value) : undefined)}
              />
            </div>
          </div>
          {(searchName || filterClass !== "all" || filterDiscipline !== "all" || startDate || endDate) && (
            <div className="mt-4">
              <Button
                variant="outline"
                className="gap-2"
                onClick={() => { setSearchName(""); setFilterClass("all"); setFilterDiscipline("all"); setStartDate(undefined); setEndDate(undefined); }}
              >
                <X className="h-4 w-4" />
                Limpar Filtros
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <DataTable data={filteredData} columns={columns} emptyMessage="Nenhuma ocorrência encontrada." />

      {/* Modal — nova ocorrência */}
      <Dialog open={isFormOpen} onOpenChange={(open) => { if (!open) handleCloseForm(); }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nova Ocorrência</DialogTitle>
            <DialogDescription>Todos os campos marcados com * são obrigatórios</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { void handleSubmit(e); }} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label htmlFor="form-class">Turma *</Label>
              <Select value={selectedClass} onValueChange={(v) => { setSelectedClass(v); setSelectedStudentForm(""); setSelectedOffering(""); }}>
                <SelectTrigger id="form-class"><SelectValue placeholder="Selecione a turma" /></SelectTrigger>
                <SelectContent>
                  {classes.map((cls) => (
                    <SelectItem key={cls.id} value={cls.id}>{cls.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="form-student">Aluno *</Label>
              <Select value={selectedStudentForm} onValueChange={setSelectedStudentForm} disabled={!selectedClass}>
                <SelectTrigger id="form-student"><SelectValue placeholder="Selecione o aluno" /></SelectTrigger>
                <SelectContent>
                  {filteredStudentsForm.map((student) => (
                    <SelectItem key={student.id} value={student.id}>
                      {student.name}{student.registrationNumber ? ` - ${student.registrationNumber}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="form-type">Tipo de Ocorrência *</Label>
              <Select value={occurrenceType} onValueChange={setOccurrenceType}>
                <SelectTrigger id="form-type"><SelectValue placeholder="Selecione o tipo" /></SelectTrigger>
                <SelectContent>
                  {occurrenceTypes.map((type) => (
                    <SelectItem key={type.id} value={type.id}>
                      <div className="flex items-center gap-2">
                        <Badge className={type.color}>{type.name}</Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedClass && filteredOfferings.length > 0 && (
              <div className="space-y-2">
                <Label htmlFor="form-offering">Vincular à Oferta (opcional)</Label>
                <Select value={selectedOffering} onValueChange={setSelectedOffering}>
                  <SelectTrigger id="form-offering"><SelectValue placeholder="Selecione a oferta de disciplina" /></SelectTrigger>
                  <SelectContent>
                    {filteredOfferings.map((o) => (
                      <SelectItem key={o.id} value={o.id}>{o.discipline.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">Vincular afeta a nota atitudinal do aluno nesta disciplina</p>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="form-custom-date"
                  checked={customDate}
                  onCheckedChange={(v) => { setCustomDate(!!v); setSelectedDate(""); }}
                />
                <Label htmlFor="form-custom-date" className="cursor-pointer font-normal">
                  Registrar para outra data
                </Label>
              </div>
              {customDate && (
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  max={new Date().toISOString().split("T")[0]}
                />
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="form-description">Descrição (opcional)</Label>
              <Textarea
                id="form-description"
                placeholder="Adicione detalhes sobre a ocorrência..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <Button type="button" variant="outline" onClick={handleCloseForm} disabled={isSaving}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                {isSaving ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirmação de exclusão */}
      <AlertDialog open={!!occurrenceToDelete} onOpenChange={(open) => { if (!open) setOccurrenceToDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir ocorrência</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir esta ocorrência? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => { void handleDeleteOccurrence(); }}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Modal — detalhes do aluno */}
      <Dialog open={!!selectedStudent} onOpenChange={() => setSelectedStudent(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detalhes das Ocorrências</DialogTitle>
            <DialogDescription>
              {selectedStudent && students.find((s) => s.id === selectedStudent)?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            {studentOccurrences.map((occ) => {
              const cls = classes.find((c) => c.id === occ.classId);
              const occType = occurrenceTypes.find((t) => t.id === occ.typeId);
              const discipline = occ.offeringId ? offerings.find((o) => o.id === occ.offeringId)?.discipline.name : null;
              return (
                <Card key={occ.id}>
                  <CardContent className="pt-6">
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge className={occType?.color || "bg-muted text-muted-foreground"}>
                            {occType?.name || "Tipo desconhecido"}
                          </Badge>
                          <span className="text-sm text-muted-foreground">{cls?.name}</span>
                          {discipline && (
                            <span className="text-sm text-muted-foreground">· {discipline}</span>
                          )}
                        </div>
                        {occ.description && <p className="text-sm">{occ.description}</p>}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-muted-foreground whitespace-nowrap">
                          {format(new Date(occ.date), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 w-8 p-0"
                          onClick={() => setOccurrenceToDelete(occ.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
            {studentOccurrences.length === 0 && (
              <p className="text-center text-muted-foreground py-8">Nenhuma ocorrência encontrada.</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
