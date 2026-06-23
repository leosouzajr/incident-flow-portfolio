"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { toast } from "sonner";
import { Plus, Trash2, Layers, Loader2 } from "lucide-react";
import type { Class, Discipline } from "@/types";

interface OfferingWithRelations {
  id: string;
  disciplineId: string;
  classId: string;
  createdAt: string;
  discipline: { id: string; name: string };
  class: { id: string; name: string };
}

function SearchParamsHandler({ onNewAction }: { onNewAction: () => void }) {
  const searchParams = useSearchParams();
  useEffect(() => {
    if (searchParams.get("action") === "new") onNewAction();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);
  return null;
}

export default function OfertasPage() {
  const [offerings, setOfferings] = useState<OfferingWithRelations[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [disciplines, setDisciplines] = useState<Discipline[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterClassId, setFilterClassId] = useState<string>("all");

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ disciplineId: "", classId: "" });
  const [isSaving, setIsSaving] = useState(false);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [offRes, classRes, discRes] = await Promise.all([
        fetch("/api/offerings"),
        fetch("/api/classes"),
        fetch("/api/disciplines"),
      ]);
      if (!offRes.ok || !classRes.ok || !discRes.ok) throw new Error("Erro ao buscar dados");
      const [offData, classData, discData] = await Promise.all([
        offRes.json() as Promise<OfferingWithRelations[]>,
        classRes.json() as Promise<Class[]>,
        discRes.json() as Promise<Discipline[]>,
      ]);
      const byName = (a: { name?: string; discipline?: { name: string } }, b: typeof a) => {
        const na = a.name ?? a.discipline?.name ?? "";
        const nb = b.name ?? b.discipline?.name ?? "";
        return na.localeCompare(nb, "pt-BR");
      };
      setOfferings([...offData].sort(byName));
      setClasses([...classData].sort(byName));
      setDisciplines([...discData].sort(byName));
    } catch {
      toast.error("Não foi possível carregar as ofertas");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);


  const filtered = filterClassId === "all"
    ? offerings
    : offerings.filter((o) => o.classId === filterClassId);

  const handleOpenDialog = () => {
    setFormData({ disciplineId: "", classId: "" });
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.disciplineId || !formData.classId) {
      toast.error("Selecione a disciplina e a turma");
      return;
    }
    setIsSaving(true);
    try {
      const res = await fetch("/api/offerings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (res.status === 409) {
        toast.error("Esta disciplina já está vinculada a esta turma");
        return;
      }
      if (!res.ok) throw new Error("Erro ao criar");
      toast.success("Oferta criada com sucesso");
      setIsDialogOpen(false);
      await fetchData();
    } catch {
      toast.error("Não foi possível criar a oferta");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      const res = await fetch(`/api/offerings/${deleteId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Erro ao excluir");
      toast.success("Oferta excluída com sucesso");
      await fetchData();
    } catch {
      toast.error("Não foi possível excluir a oferta");
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <div className="space-y-6">
      <Suspense fallback={null}>
        <SearchParamsHandler onNewAction={() => { setFormData({ disciplineId: "", classId: "" }); setIsDialogOpen(true); }} />
      </Suspense>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Ofertas</h2>
          <p className="text-muted-foreground">Gerencie as disciplinas por turma</p>
        </div>
        <Button onClick={handleOpenDialog} className="gap-2 h-10">
          <Plus className="h-4 w-4" />
          Nova Oferta
        </Button>
      </div>

      <div className="flex items-center gap-3">
        <Label className="shrink-0">Filtrar por turma:</Label>
        <Select value={filterClassId} onValueChange={setFilterClassId}>
          <SelectTrigger className="w-48">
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

      {isLoading ? (
        <Card>
          <CardContent className="py-8">
            <p className="text-muted-foreground">Carregando...</p>
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Layers className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Nenhuma oferta cadastrada.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((offering) => (
            <Card key={offering.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <CardTitle className="text-base truncate">{offering.discipline.name}</CardTitle>
                    <CardDescription>
                      <Badge variant="outline" className="text-xs">{offering.class.name}</Badge>
                    </CardDescription>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button
                      size="sm"
                      variant="destructive"
                      className="h-8 w-8 p-0"
                      onClick={() => setDeleteId(offering.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova Oferta</DialogTitle>
            <DialogDescription>Vincule uma disciplina a uma turma</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { void handleSubmit(e); }} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="offer-discipline">Disciplina *</Label>
              <Select
                value={formData.disciplineId}
                onValueChange={(v) => setFormData({ ...formData, disciplineId: v })}
              >
                <SelectTrigger id="offer-discipline">
                  <SelectValue placeholder="Selecione a disciplina" />
                </SelectTrigger>
                <SelectContent>
                  {disciplines.map((disc) => (
                    <SelectItem key={disc.id} value={disc.id}>{disc.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="offer-class">Turma *</Label>
              <Select
                value={formData.classId}
                onValueChange={(v) => setFormData({ ...formData, classId: v })}
              >
                <SelectTrigger id="offer-class">
                  <SelectValue placeholder="Selecione a turma" />
                </SelectTrigger>
                <SelectContent>
                  {classes.map((cls) => (
                    <SelectItem key={cls.id} value={cls.id}>{cls.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} disabled={isSaving}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                Criar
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
        description="Tem certeza que deseja excluir esta oferta? Todas as avaliações e atividades serão removidas."
      />
    </div>
  );
}
