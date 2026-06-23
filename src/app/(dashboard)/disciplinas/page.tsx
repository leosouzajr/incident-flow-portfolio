"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Loader2 } from "lucide-react";

interface DisciplineWithCount {
  id: string;
  name: string;
  createdAt: string;
  _count: { offerings: number };
}

function SearchParamsHandler({ onNewAction }: { onNewAction: () => void }) {
  const searchParams = useSearchParams();
  useEffect(() => {
    if (searchParams.get("action") === "new") onNewAction();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);
  return null;
}

export default function DisciplinasPage() {
  const [disciplines, setDisciplines] = useState<DisciplineWithCount[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const fetchDisciplines = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/disciplines");
      if (!res.ok) throw new Error("Erro ao buscar disciplinas");
      const data = await res.json() as DisciplineWithCount[];
      setDisciplines([...data].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")));
    } catch {
      toast.error("Não foi possível carregar as disciplinas");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchDisciplines();
  }, [fetchDisciplines]);


  const handleOpenDialog = (disc?: DisciplineWithCount) => {
    if (disc) {
      setEditingId(disc.id);
      setName(disc.name);
    } else {
      setEditingId(null);
      setName("");
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Informe o nome da disciplina");
      return;
    }
    setIsSaving(true);
    try {
      if (editingId) {
        const res = await fetch(`/api/disciplines/${editingId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        });
        if (!res.ok) throw new Error("Erro ao atualizar");
        toast.success("Disciplina atualizada com sucesso");
      } else {
        const res = await fetch("/api/disciplines", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        });
        if (!res.ok) throw new Error("Erro ao criar");
        toast.success("Disciplina criada com sucesso");
      }
      setIsDialogOpen(false);
      await fetchDisciplines();
    } catch {
      toast.error("Não foi possível salvar a disciplina");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      const res = await fetch(`/api/disciplines/${deleteId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Erro ao excluir");
      toast.success("Disciplina excluída com sucesso");
      await fetchDisciplines();
    } catch {
      toast.error("Não foi possível excluir a disciplina");
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <div className="space-y-6">
      <Suspense fallback={null}>
        <SearchParamsHandler onNewAction={() => { setEditingId(null); setName(""); setIsDialogOpen(true); }} />
      </Suspense>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Disciplinas</h2>
          <p className="text-muted-foreground">Catálogo de disciplinas disponíveis</p>
        </div>
        <Button onClick={() => handleOpenDialog()} className="gap-2 h-10">
          <Plus className="h-4 w-4" />
          Nova Disciplina
        </Button>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Carregando...</p>
      ) : disciplines.length === 0 ? (
        <p className="text-muted-foreground">Nenhuma disciplina cadastrada.</p>
      ) : (
        <div className="rounded-md border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Nome</th>
                <th className="px-4 py-3 text-center font-medium text-muted-foreground">Qtd Ofertas</th>
                <th className="px-4 py-3 text-right font-medium text-muted-foreground">Ações</th>
              </tr>
            </thead>
            <tbody>
              {disciplines.map((disc) => (
                <tr key={disc.id} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium">{disc.name}</td>
                  <td className="px-4 py-3 text-center text-muted-foreground">
                    {disc._count.offerings}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex gap-2 justify-end">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 w-8 p-0"
                        onClick={() => handleOpenDialog(disc)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        className="h-8 w-8 p-0"
                        onClick={() => setDeleteId(disc.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar Disciplina" : "Nova Disciplina"}</DialogTitle>
            <DialogDescription>Preencha os dados da disciplina</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { void handleSubmit(e); }} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="disc-name">Nome *</Label>
              <Input
                id="disc-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Matemática, Português..."
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} disabled={isSaving}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingId ? "Salvar" : "Criar"}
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
        description="Tem certeza que deseja excluir esta disciplina? Todas as ofertas vinculadas serão removidas."
      />
    </div>
  );
}
