"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useData } from "@/hooks/useData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { DataTable } from "@/components/common/DataTable";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Upload, Download, AlertCircle, CheckCircle2, Loader2, UserPlus } from "lucide-react";
import * as XLSX from "xlsx";
import type { Student } from "@/types";

type CsvRow = {
  line: number;
  name: string;
  registrationNumber: string;
  className: string;
  classId: string | null;
  error: string | null;
};

function SearchParamsHandler({ onNewAction, onImportAction, onChoiceAction }: { onNewAction: () => void; onImportAction: () => void; onChoiceAction: () => void }) {
  const searchParams = useSearchParams();
  useEffect(() => {
    const action = searchParams.get("action");
    if (action === "new") onNewAction();
    if (action === "import") onImportAction();
    if (action === "choice") onChoiceAction();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);
  return null;
}

export default function StudentsPage() {
  const { students, classes, isLoading, error, createStudent, updateStudent, deleteStudent } = useData();
  const qc = useQueryClient();
  const [isChoiceOpen, setIsChoiceOpen] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: "", classId: "", registrationNumber: "" });

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  const [isCsvDialogOpen, setIsCsvDialogOpen] = useState(false);
  const [csvRows, setCsvRows] = useState<CsvRow[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [filterClassId, setFilterClassId] = useState("all");


  const filteredStudents = filterClassId === "all"
    ? students
    : students.filter((s) => s.classId === filterClassId);

  const allSelected = filteredStudents.length > 0 && filteredStudents.every((s) => selectedIds.has(s.id));
  const someSelected = filteredStudents.some((s) => selectedIds.has(s.id));

  const handleExport = () => {
    const selectedClass = filterClassId !== "all" ? classes.find((c) => c.id === filterClassId) : null;
    const rows = filteredStudents.map((s) => ({
      nome: s.name,
      matricula: s.registrationNumber ?? "",
      turma: classes.find((c) => c.id === s.classId)?.name ?? "",
    }));
    const ws = XLSX.utils.json_to_sheet(rows, { header: ["nome", "matricula", "turma"] });
    ws["!cols"] = [{ wch: 35 }, { wch: 15 }, { wch: 20 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Alunos");
    const fileName = selectedClass ? `alunos_${selectedClass.name.replace(/\s+/g, "_")}.xlsx` : "alunos_todas_turmas.xlsx";
    XLSX.writeFile(wb, fileName);
  };

  const handleDownloadTemplate = () => {
    const ws = XLSX.utils.aoa_to_sheet([
      ["nome", "matricula", "turma"],
      ["João Silva", "", "RDC 2026"],
      ["Maria Souza", "2024001", "RDC 2026"],
    ]);
    ws["!cols"] = [{ wch: 30 }, { wch: 15 }, { wch: 15 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Alunos");
    XLSX.writeFile(wb, "modelo_alunos.xlsx");
  };

  const handleExcelFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const data = new Uint8Array(ev.target?.result as ArrayBuffer);
      const wb = XLSX.read(data, { type: "array" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rawRows = XLSX.utils.sheet_to_json<Record<string, string>>(ws, { defval: "" });

      const rows: CsvRow[] = rawRows.map((raw, i) => {
        const name = String(raw["nome"] ?? raw["Nome"] ?? "").trim();
        const registrationNumber = String(raw["matricula"] ?? raw["Matrícula"] ?? raw["matricula"] ?? "").trim();
        const className = String(raw["turma"] ?? raw["Turma"] ?? "").trim();
        let error: string | null = null;
        let classId: string | null = null;

        if (!name) {
          error = "Nome obrigatório";
        } else {
          const parts = className.split(/\s+/);
          const codePart = parts[0]?.toLowerCase();
          const yearPart = parts[1] ? parseInt(parts[1]) : NaN;
          const found = classes.find((c) => {
            if (!isNaN(yearPart))
              return c.code.toLowerCase() === codePart && c.entryYear === yearPart;
            return c.name.toLowerCase() === className.toLowerCase();
          });
          if (!found) error = className ? `Turma "${className}" não encontrada (use o formato: RDC 2026)` : "Turma obrigatória";
          else classId = found.id;
        }

        return { line: i + 2, name, registrationNumber, className, classId, error };
      });

      setCsvRows(rows);
    };
    reader.readAsArrayBuffer(file);
    e.target.value = "";
  };

  const handleImport = async () => {
    const valid = csvRows.filter((r) => !r.error && r.classId);
    if (valid.length === 0) return;

    setIsImporting(true);
    try {
      const res = await fetch("/api/students/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          students: valid.map((r) => ({
            name: r.name,
            registrationNumber: r.registrationNumber || null,
            classId: r.classId,
          })),
        }),
      });
      if (!res.ok) throw new Error("Erro ao importar");
      const { count } = await res.json() as { count: number };
      await qc.invalidateQueries({ queryKey: ["students"] });
      toast.success(`${count} aluno(s) importado(s) com sucesso`);
      setIsCsvDialogOpen(false);
      setCsvRows([]);
    } catch {
      toast.error("Não foi possível importar os alunos");
    } finally {
      setIsImporting(false);
    }
  };

  const handleOpenDialog = (student?: Student) => {
    if (student) {
      setEditingStudent(student);
      setFormData({ name: student.name, classId: student.classId, registrationNumber: student.registrationNumber ?? "" });
    } else {
      setEditingStudent(null);
      setFormData({ name: "", classId: "", registrationNumber: "" });
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.classId) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }
    setIsSaving(true);
    try {
      if (editingStudent) {
        await updateStudent(editingStudent.id, formData);
        toast.success("Aluno atualizado com sucesso");
      } else {
        await createStudent(formData);
        toast.success("Aluno cadastrado com sucesso");
      }
      setIsDialogOpen(false);
      setEditingStudent(null);
      setFormData({ name: "", classId: "", registrationNumber: "" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível salvar o aluno.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteStudent(deleteId);
      toast.success("Aluno excluído com sucesso");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível excluir o aluno.");
    } finally {
      setDeleteId(null);
    }
  };

  const handleBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    setIsBulkDeleting(true);
    try {
      const res = await fetch("/api/students/bulk", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      if (!res.ok) throw new Error("Erro ao excluir");
      const { count } = await res.json() as { count: number };
      await qc.invalidateQueries({ queryKey: ["students"] });
      setSelectedIds(new Set());
      toast.success(`${count} aluno(s) excluído(s) com sucesso`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível excluir os alunos.");
    } finally {
      setIsBulkDeleting(false);
      setShowBulkDeleteConfirm(false);
    }
  };

  const columns = [
    {
      header: (
        <Checkbox
          checked={allSelected ? true : someSelected ? "indeterminate" : false}
          onCheckedChange={(checked) => {
            if (checked) setSelectedIds(new Set(filteredStudents.map((s) => s.id)));
            else setSelectedIds(new Set());
          }}
          aria-label="Selecionar todos"
        />
      ),
      accessor: (item: Student) => (
        <Checkbox
          checked={selectedIds.has(item.id)}
          onCheckedChange={(checked) => {
            setSelectedIds((prev) => {
              const next = new Set(prev);
              if (checked) next.add(item.id);
              else next.delete(item.id);
              return next;
            });
          }}
          onClick={(e) => e.stopPropagation()}
          aria-label={`Selecionar ${item.name}`}
        />
      ),
      className: "w-10",
    },
    { header: "Nome", accessor: (item: Student) => item.name },
    { header: "Matrícula", accessor: (item: Student) => item.registrationNumber || "-", className: "hidden md:table-cell" },
    {
      header: "Turma",
      accessor: (item: Student) => classes.find((c) => c.id === item.classId)?.name || "-",
      className: "hidden md:table-cell",
    },
    {
      header: "Ações",
      accessor: (item: Student) => (
        <div className="flex gap-2 justify-end">
          <Button size="sm" variant="outline" onClick={() => handleOpenDialog(item)}>
            <Pencil className="h-4 w-4" />
          </Button>
          <Button size="sm" variant="destructive" onClick={() => setDeleteId(item.id)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
      className: "text-right",
    },
  ];

  if (isLoading) {
    return <Card><CardHeader><CardTitle>Alunos</CardTitle></CardHeader><CardContent><p className="text-muted-foreground">Carregando...</p></CardContent></Card>;
  }

  if (error) {
    return <Card><CardHeader><CardTitle>Alunos</CardTitle></CardHeader><CardContent><p className="text-destructive">{error}</p></CardContent></Card>;
  }

  return (
    <div className="space-y-6">
      <Suspense fallback={null}>
        <SearchParamsHandler
          onNewAction={() => { setEditingStudent(null); setFormData({ name: "", classId: "", registrationNumber: "" }); setIsDialogOpen(true); }}
          onImportAction={() => { setIsCsvDialogOpen(true); }}
          onChoiceAction={() => { setIsChoiceOpen(true); }}
        />
      </Suspense>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Alunos</h2>
          <p className="text-muted-foreground">Gerencie os alunos cadastrados no sistema</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExport} disabled={filteredStudents.length === 0} className="gap-2">
            <Download className="h-4 w-4" />
            Exportar Planilha
          </Button>
          <Button variant="outline" onClick={() => { setCsvRows([]); setIsCsvDialogOpen(true); }} className="gap-2">
            <Upload className="h-4 w-4" />
            Importar Planilha
          </Button>
          <Button onClick={() => handleOpenDialog()} className="gap-2">
            <Plus className="h-4 w-4" />
            Novo Aluno
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Label className="shrink-0">Filtrar por turma:</Label>
        <Select value={filterClassId} onValueChange={(v) => { setFilterClassId(v); setSelectedIds(new Set()); }}>
          <SelectTrigger className="w-56">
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

      {someSelected && (
        <div className="flex items-center gap-3 rounded-lg border bg-muted/50 px-4 py-2.5">
          <span className="text-sm font-medium">{selectedIds.size} aluno(s) selecionado(s)</span>
          <Button
            size="sm"
            variant="destructive"
            className="gap-2 ml-auto"
            disabled={isBulkDeleting}
            onClick={() => setShowBulkDeleteConfirm(true)}
          >
            <Trash2 className="h-4 w-4" />
            Excluir selecionados
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelectedIds(new Set())}>
            Cancelar
          </Button>
        </div>
      )}

      <DataTable data={filteredStudents} columns={columns} emptyMessage="Nenhum aluno cadastrado." />

      <Dialog open={isChoiceOpen} onOpenChange={setIsChoiceOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Adicionar alunos</DialogTitle>
            <DialogDescription>Escolha como deseja adicionar os alunos à turma.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 mt-1">
            <button
              type="button"
              className="flex items-start gap-4 rounded-lg border p-4 hover:bg-accent transition-colors text-left"
              onClick={() => { setIsChoiceOpen(false); setIsCsvDialogOpen(true); }}
            >
              <Upload className="h-7 w-7 text-primary mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold text-sm">Importar por planilha</p>
                <p className="text-xs text-muted-foreground mt-0.5">Adicione vários alunos de uma vez enviando um arquivo Excel ou CSV</p>
              </div>
            </button>
            <button
              type="button"
              className="flex items-start gap-4 rounded-lg border p-4 hover:bg-accent transition-colors text-left"
              onClick={() => { setIsChoiceOpen(false); setEditingStudent(null); setFormData({ name: "", classId: "", registrationNumber: "" }); setIsDialogOpen(true); }}
            >
              <UserPlus className="h-7 w-7 text-primary mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold text-sm">Adicionar individualmente</p>
                <p className="text-xs text-muted-foreground mt-0.5">Cadastre um aluno por vez informando nome, turma e matrícula</p>
              </div>
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingStudent ? "Editar Aluno" : "Novo Aluno"}</DialogTitle>
            <DialogDescription>Preencha os dados do aluno</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="student-name">Nome *</Label>
              <Input
                id="student-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Nome completo do aluno"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="student-registration">Matrícula</Label>
              <Input
                id="student-registration"
                value={formData.registrationNumber}
                onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
                placeholder="Número de matrícula"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="student-class">Turma *</Label>
              <Select value={formData.classId} onValueChange={(v) => setFormData({ ...formData, classId: v })}>
                <SelectTrigger id="student-class"><SelectValue placeholder="Selecione a turma" /></SelectTrigger>
                <SelectContent>
                  {classes.map((cls) => (
                    <SelectItem key={cls.id} value={cls.id}>{cls.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} disabled={isSaving}>Cancelar</Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingStudent ? "Salvar" : "Cadastrar"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isCsvDialogOpen} onOpenChange={(open) => { setIsCsvDialogOpen(open); if (!open) setCsvRows([]); }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Importar Alunos por Planilha</DialogTitle>
            <DialogDescription>
              O arquivo deve conter as colunas: <code className="text-xs bg-muted px-1 rounded">nome</code>, <code className="text-xs bg-muted px-1 rounded">matricula</code> e <code className="text-xs bg-muted px-1 rounded">turma</code>. A matrícula é opcional. Para a turma, use o formato <code className="text-xs bg-muted px-1 rounded">RDC 2026</code>.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" onClick={handleDownloadTemplate} className="gap-2">
                <Download className="h-4 w-4" />
                Baixar modelo
              </Button>
              <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} className="gap-2">
                <Upload className="h-4 w-4" />
                Selecionar planilha
              </Button>
              <input ref={fileInputRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={handleExcelFile} />
            </div>

            {csvRows.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{csvRows.length} linha(s) lida(s)</span>
                  <div className="flex gap-3">
                    <span className="flex items-center gap-1 text-green-600">
                      <CheckCircle2 className="h-4 w-4" />
                      {csvRows.filter((r) => !r.error).length} válida(s)
                    </span>
                    {csvRows.some((r) => r.error) && (
                      <span className="flex items-center gap-1 text-destructive">
                        <AlertCircle className="h-4 w-4" />
                        {csvRows.filter((r) => r.error).length} com erro
                      </span>
                    )}
                  </div>
                </div>

                <div className="max-h-64 overflow-y-auto rounded-md border text-sm">
                  <table className="w-full">
                    <thead className="bg-muted sticky top-0">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium">Linha</th>
                        <th className="px-3 py-2 text-left font-medium">Nome</th>
                        <th className="px-3 py-2 text-left font-medium">Matrícula</th>
                        <th className="px-3 py-2 text-left font-medium">Turma</th>
                        <th className="px-3 py-2 text-left font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {csvRows.map((row) => (
                        <tr key={row.line} className={row.error ? "bg-destructive/5" : ""}>
                          <td className="px-3 py-2 text-muted-foreground">{row.line}</td>
                          <td className="px-3 py-2">{row.name || <span className="text-muted-foreground italic">vazio</span>}</td>
                          <td className="px-3 py-2 text-muted-foreground">{row.registrationNumber || "-"}</td>
                          <td className="px-3 py-2">{row.className || "-"}</td>
                          <td className="px-3 py-2">
                            {row.error
                              ? <Badge variant="destructive" className="text-xs">{row.error}</Badge>
                              : <Badge variant="outline" className="text-xs text-green-600 border-green-600">OK</Badge>
                            }
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => { setIsCsvDialogOpen(false); setCsvRows([]); }}>
                Cancelar
              </Button>
              <Button
                onClick={handleImport}
                disabled={isImporting || csvRows.filter((r) => !r.error).length === 0}
              >
                {isImporting ? "Importando..." : `Importar ${csvRows.filter((r) => !r.error).length} aluno(s)`}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
        onConfirm={() => { void handleDelete(); }}
        title="Confirmar exclusão"
        description="Tem certeza que deseja excluir este aluno? Esta ação não pode ser desfeita."
      />

      <ConfirmDialog
        open={showBulkDeleteConfirm}
        onOpenChange={setShowBulkDeleteConfirm}
        onConfirm={() => { void handleBulkDelete(); }}
        title="Confirmar exclusão em massa"
        description={`Tem certeza que deseja excluir ${selectedIds.size} aluno(s)? Esta ação não pode ser desfeita.`}
      />
    </div>
  );
}
