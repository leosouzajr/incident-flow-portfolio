"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useData } from "@/hooks/useData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DataTable } from "@/components/common/DataTable";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import type { Class } from "@/types";

function SearchParamsHandler({ onNewAction }: { onNewAction: () => void }) {
  const searchParams = useSearchParams();
  useEffect(() => {
    if (searchParams.get("action") === "new") onNewAction();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);
  return null;
}

export default function ClassesPage() {
  const { classes, isLoading, error, createClass, updateClass, deleteClass } = useData();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<Class | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({ code: "", entryYear: String(new Date().getFullYear()) });


  const handleOpenDialog = (cls?: Class) => {
    if (cls) {
      setEditingClass(cls);
      setFormData({ code: cls.code, entryYear: String(cls.entryYear) });
    } else {
      setEditingClass(null);
      setFormData({ code: "", entryYear: String(new Date().getFullYear()) });
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = formData.code.trim().toUpperCase();
    const entryYear = parseInt(formData.entryYear);
    if (!code || code.length !== 3 || isNaN(entryYear)) {
      toast.error("Informe o código (3 letras) e o ano de entrada válido");
      return;
    }
    setIsSaving(true);
    try {
      if (editingClass) {
        await updateClass(editingClass.id, { code, entryYear });
        toast.success("Turma atualizada com sucesso");
      } else {
        await createClass({ code, entryYear });
        toast.success("Turma cadastrada com sucesso");
      }
      setIsDialogOpen(false);
      setEditingClass(null);
      setFormData({ code: "", entryYear: String(new Date().getFullYear()) });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível salvar a turma.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteClass(deleteId);
      toast.success("Turma excluída com sucesso");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível excluir a turma.");
    } finally {
      setDeleteId(null);
    }
  };

  const columns = [
    { header: "Turma", accessor: (item: Class) => item.name },
    { header: "Código", accessor: (item: Class) => item.code, className: "hidden md:table-cell" },
    { header: "Ano de Entrada", accessor: (item: Class) => item.entryYear, className: "hidden md:table-cell" },
    {
      header: "Ações",
      accessor: (item: Class) => (
        <div className="flex gap-2 justify-end">
          <Button size="sm" variant="outline" onClick={() => handleOpenDialog(item)}><Pencil className="h-4 w-4" /></Button>
          <Button size="sm" variant="destructive" onClick={() => setDeleteId(item.id)}><Trash2 className="h-4 w-4" /></Button>
        </div>
      ),
      className: "text-right",
    },
  ];

  if (isLoading) {
    return <Card><CardHeader><CardTitle>Turmas</CardTitle></CardHeader><CardContent><p className="text-muted-foreground">Carregando...</p></CardContent></Card>;
  }

  if (error) {
    return <Card><CardHeader><CardTitle>Turmas</CardTitle></CardHeader><CardContent><p className="text-destructive">{error}</p></CardContent></Card>;
  }

  return (
    <div className="space-y-6">
      <Suspense fallback={null}>
        <SearchParamsHandler onNewAction={() => { setEditingClass(null); setFormData({ code: "", entryYear: String(new Date().getFullYear()) }); setIsDialogOpen(true); }} />
      </Suspense>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Turmas</h2>
          <p className="text-muted-foreground">Gerencie as turmas cadastradas no sistema</p>
        </div>
        <Button onClick={() => handleOpenDialog()} className="gap-2">
          <Plus className="h-4 w-4" />
          Nova Turma
        </Button>
      </div>

      <DataTable data={classes} columns={columns} emptyMessage="Nenhuma turma cadastrada." />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingClass ? "Editar Turma" : "Nova Turma"}</DialogTitle>
            <DialogDescription>Informe o código e o ano de entrada da turma</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="class-code">Código *</Label>
              <Input
                id="class-code"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                placeholder="Ex: RDC"
                maxLength={3}
                className="uppercase"
              />
              <p className="text-xs text-muted-foreground">3 letras identificadoras da turma</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="class-entry-year">Ano de entrada *</Label>
              <Input
                id="class-entry-year"
                type="number"
                inputMode="numeric"
                value={formData.entryYear}
                onChange={(e) => setFormData({ ...formData, entryYear: e.target.value })}
                placeholder={String(new Date().getFullYear())}
                min={2000}
                max={2100}
              />
              <p className="text-xs text-muted-foreground">
                {formData.entryYear && !isNaN(parseInt(formData.entryYear)) && (() => {
                  const ey = parseInt(formData.entryYear);
                  const sy = new Date().getFullYear() - ey + 1;
                  const label = sy >= 1 && sy <= 3 ? `${sy}º ano` : sy < 1 ? "Pré-ingresso" : "Egresso";
                  const entryYY = String(ey).slice(-2);
                  const exitYY = String(ey + 2).slice(-2);
                  return `Será exibida como: ${label} - ${formData.code.toUpperCase() || "???"}  ${entryYY}-${exitYY}`;
                })()}
              </p>
            </div>
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} disabled={isSaving}>Cancelar</Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingClass ? "Salvar" : "Cadastrar"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
        onConfirm={() => { void handleDelete(); }}
        title="Confirmar exclusão"
        description="Tem certeza que deseja excluir esta turma? Esta ação não pode ser desfeita."
      />
    </div>
  );
}
