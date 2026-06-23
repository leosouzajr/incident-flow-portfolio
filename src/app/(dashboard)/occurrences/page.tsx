"use client";

import { useState } from "react";
import { useData } from "@/hooks/useData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DataTable } from "@/components/common/DataTable";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { OccurrenceTypeDefinition } from "@/types";

const colorOptions = [
  { value: "bg-warning text-warning-foreground", label: "Amarelo (Aviso)" },
  { value: "bg-primary text-primary-foreground", label: "Azul (Primário)" },
  { value: "bg-destructive text-destructive-foreground", label: "Vermelho (Grave)" },
  { value: "bg-muted text-muted-foreground", label: "Cinza (Leve)" },
  { value: "bg-secondary text-secondary-foreground", label: "Verde (Secundário)" },
];

export default function OccurrencesPage() {
  const { occurrenceTypes, isLoading, error, createOccurrenceType, updateOccurrenceType, deleteOccurrenceType } = useData();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingType, setEditingType] = useState<OccurrenceTypeDefinition | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<{ name: string; color: string; severity: "LEVE" | "MEDIA" | "GRAVE" }>({ name: "", color: "", severity: "MEDIA" });

  const handleOpenDialog = (type?: OccurrenceTypeDefinition) => {
    if (type) {
      setEditingType(type);
      setFormData({ name: type.name, color: type.color, severity: type.severity });
    } else {
      setEditingType(null);
      setFormData({ name: "", color: "", severity: "MEDIA" });
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.color || !formData.severity) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }
    setIsSaving(true);
    try {
      if (editingType) {
        await updateOccurrenceType(editingType.id, formData);
        toast.success("Tipo de ocorrência atualizado com sucesso");
      } else {
        await createOccurrenceType(formData);
        toast.success("Tipo de ocorrência criado com sucesso");
      }
      setIsDialogOpen(false);
      setEditingType(null);
      setFormData({ name: "", color: "", severity: "MEDIA" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível salvar o tipo.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteOccurrenceType(deleteId);
      toast.success("Tipo de ocorrência excluído com sucesso");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível excluir o tipo.");
    } finally {
      setDeleteId(null);
    }
  };

  const severityLabel: Record<string, string> = { LEVE: "Leve", MEDIA: "Média", GRAVE: "Grave" };
  const severityVariant: Record<string, string> = {
    LEVE: "bg-muted text-muted-foreground",
    MEDIA: "bg-warning text-warning-foreground",
    GRAVE: "bg-destructive text-destructive-foreground",
  };

  const columns = [
    { header: "Nome do Tipo", accessor: (item: OccurrenceTypeDefinition) => item.name },
    {
      header: "Cor/Categoria",
      accessor: (item: OccurrenceTypeDefinition) => <Badge className={item.color}>{item.name}</Badge>,
      className: "hidden md:table-cell",
    },
    {
      header: "Gravidade",
      accessor: (item: OccurrenceTypeDefinition) => (
        <Badge className={severityVariant[item.severity] ?? ""}>{severityLabel[item.severity] ?? item.severity}</Badge>
      ),
      className: "hidden md:table-cell",
    },
    {
      header: "Data de Criação",
      accessor: (item: OccurrenceTypeDefinition) => format(new Date(item.createdAt), "dd/MM/yyyy", { locale: ptBR }),
      className: "hidden lg:table-cell",
    },
    {
      header: "Ações",
      accessor: (item: OccurrenceTypeDefinition) => (
        <div className="flex gap-2 justify-end">
          <Button size="sm" variant="outline" onClick={() => handleOpenDialog(item)}><Pencil className="h-4 w-4" /></Button>
          <Button size="sm" variant="destructive" onClick={() => setDeleteId(item.id)}><Trash2 className="h-4 w-4" /></Button>
        </div>
      ),
      className: "text-right",
    },
  ];

  if (isLoading) {
    return <Card><CardHeader><CardTitle>Tipos de Ocorrências</CardTitle></CardHeader><CardContent><p className="text-muted-foreground">Carregando...</p></CardContent></Card>;
  }

  if (error) {
    return <Card><CardHeader><CardTitle>Tipos de Ocorrências</CardTitle></CardHeader><CardContent><p className="text-destructive">{error}</p></CardContent></Card>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Tipos de Ocorrências</h2>
          <p className="text-muted-foreground">Gerencie os tipos de ocorrências disciplinares do sistema</p>
        </div>
        <Button onClick={() => handleOpenDialog()} className="gap-2">
          <Plus className="h-4 w-4" />
          Novo Tipo
        </Button>
      </div>

      <DataTable data={occurrenceTypes} columns={columns} emptyMessage="Nenhum tipo de ocorrência cadastrado." />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingType ? "Editar Tipo de Ocorrência" : "Novo Tipo de Ocorrência"}</DialogTitle>
            <DialogDescription>Defina o nome e a cor/categoria do tipo de ocorrência</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="type-name">Nome do Tipo *</Label>
              <Input id="type-name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="Ex: Atraso, Fardamento, etc." />
            </div>
            <div className="space-y-2">
              <Label htmlFor="type-color">Cor/Categoria *</Label>
              <Select value={formData.color} onValueChange={(v) => setFormData({ ...formData, color: v })}>
                <SelectTrigger id="type-color"><SelectValue placeholder="Selecione a cor" /></SelectTrigger>
                <SelectContent>
                  {colorOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      <div className="flex items-center gap-2">
                        <Badge className={opt.value}>Preview</Badge>
                        <span>{opt.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="type-severity">Gravidade *</Label>
              <Select value={formData.severity} onValueChange={(v) => setFormData({ ...formData, severity: v as "LEVE" | "MEDIA" | "GRAVE" })}>
                <SelectTrigger id="type-severity"><SelectValue placeholder="Selecione a gravidade" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="LEVE">Leve (-1 pt na nota atitudinal)</SelectItem>
                  <SelectItem value="MEDIA">Média (-1 pt na nota atitudinal)</SelectItem>
                  <SelectItem value="GRAVE">Grave (-2 pts na nota atitudinal)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} disabled={isSaving}>Cancelar</Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingType ? "Salvar" : "Criar"}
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
        description="Tem certeza que deseja excluir este tipo de ocorrência? Esta ação não pode ser desfeita."
      />
    </div>
  );
}
