"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2, CalendarDays, Users, CheckCheck, ListTodo, Loader2, Filter, MessageSquare } from "lucide-react";

interface OfferingOption {
  id: string;
  discipline: { name: string };
  class: { name: string };
}

interface StudentData { id: string; name: string; }
interface StudentActivityData { id: string; activityId: string; studentId: string; delivered: boolean; notes?: string | null; }
interface ActivityData {
  id: string; name: string; dueDate?: string | null;
  studentActivities: StudentActivityData[];
}
interface OfferingDetail {
  id: string;
  class: { students: StudentData[] };
  activities: ActivityData[];
}

function SearchParamsHandler({ onNewAction }: { onNewAction: () => void }) {
  const searchParams = useSearchParams();
  useEffect(() => {
    if (searchParams.get("action") === "new") onNewAction();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);
  return null;
}

export default function AtividadesPage() {
  const [offerings, setOfferings] = useState<OfferingOption[]>([]);
  const [offeringId, setOfferingId] = useState("");
  const [offering, setOffering] = useState<OfferingDetail | null>(null);
  const [isLoadingOfferings, setIsLoadingOfferings] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [form, setForm] = useState({ name: "", dueDate: "" });
  const [dialogOfferingId, setDialogOfferingId] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [selectedActivity, setSelectedActivity] = useState<ActivityData | null>(null);
  const [showOnlyPending, setShowOnlyPending] = useState(false);
  const [confirmSelectAll, setConfirmSelectAll] = useState(false);
  const [openNotes, setOpenNotes] = useState<Record<string, boolean>>({});
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});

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


  const isDelivered = (activity: ActivityData, studentId: string): boolean =>
    activity.studentActivities.find((s) => s.studentId === studentId)?.delivered ?? false;

  const handleToggleDelivery = async (activityId: string, studentId: string, delivered: boolean) => {
    const update = (prev: OfferingDetail | null): OfferingDetail | null => {
      if (!prev) return prev;
      return {
        ...prev,
        activities: prev.activities.map((a) => {
          if (a.id !== activityId) return a;
          const exists = a.studentActivities.find((sa) => sa.studentId === studentId);
          const updated = exists
            ? a.studentActivities.map((sa) => sa.studentId === studentId ? { ...sa, delivered } : sa)
            : [...a.studentActivities, { id: "", activityId, studentId, delivered }];
          return { ...a, studentActivities: updated };
        }),
      };
    };
    setOffering(update);
    setSelectedActivity((prev) => {
      if (!prev || prev.id !== activityId) return prev;
      const exists = prev.studentActivities.find((sa) => sa.studentId === studentId);
      const updated = exists
        ? prev.studentActivities.map((sa) => sa.studentId === studentId ? { ...sa, delivered } : sa)
        : [...prev.studentActivities, { id: "", activityId, studentId, delivered }];
      return { ...prev, studentActivities: updated };
    });
    try {
      const res = await fetch("/api/student-activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activityId, studentId, delivered }),
      });
      if (!res.ok) throw new Error();
    } catch {
      toast.error("Não foi possível salvar a entrega");
      await fetchDetail(offeringId);
    }
  };

  const getNotes = (activity: ActivityData | null, studentId: string): string =>
    activity?.studentActivities.find((sa) => sa.studentId === studentId)?.notes ?? "";

  const handleSaveNote = async (activityId: string, studentId: string, notes: string) => {
    const trimmed = notes.trim();
    const delivered = isDelivered(selectedActivity ?? { id: "", name: "", studentActivities: [] }, studentId);
    const mergeSAs = (sas: StudentActivityData[]): StudentActivityData[] => {
      const exists = sas.find((sa) => sa.studentId === studentId);
      if (exists) return sas.map((sa) => sa.studentId === studentId ? { ...sa, notes: trimmed || null } : sa);
      return [...sas, { id: "", activityId, studentId, delivered, notes: trimmed || null }];
    };
    setOffering((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        activities: prev.activities.map((a) =>
          a.id !== activityId ? a : { ...a, studentActivities: mergeSAs(a.studentActivities) }
        ),
      };
    });
    setSelectedActivity((prev) =>
      !prev || prev.id !== activityId ? prev : { ...prev, studentActivities: mergeSAs(prev.studentActivities) }
    );
    // Limpa o rascunho para que na próxima abertura carregue o valor salvo
    setNotesDraft((prev) => {
      const next = { ...prev };
      delete next[`${activityId}:${studentId}`];
      return next;
    });
    try {
      const res = await fetch("/api/student-activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activityId, studentId, delivered, notes: trimmed || null }),
      });
      if (!res.ok) throw new Error();
    } catch {
      toast.error("Não foi possível salvar a observação");
      await fetchDetail(offeringId);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetOfferingId = offeringId || dialogOfferingId;
    if (!form.name.trim()) { toast.error("Informe o nome"); return; }
    if (!targetOfferingId) { toast.error("Selecione uma oferta"); return; }
    setIsSaving(true);
    try {
      const res = await fetch("/api/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offeringId: targetOfferingId, name: form.name, dueDate: form.dueDate || undefined }),
      });
      if (!res.ok) throw new Error();
      toast.success("Atividade criada");
      setIsDialogOpen(false);
      setForm({ name: "", dueDate: "" });
      if (!offeringId && dialogOfferingId) setOfferingId(dialogOfferingId);
      await fetchDetail(targetOfferingId);
    } catch {
      toast.error("Não foi possível criar a atividade");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await fetch(`/api/activities/${deleteId}`, { method: "DELETE" });
      toast.success("Atividade excluída");
      await fetchDetail(offeringId);
    } catch {
      toast.error("Não foi possível excluir");
    } finally {
      setDeleteId(null);
    }
  };

  const handleToggleAll = async (delivered: boolean) => {
    if (!selectedActivity) return;
    const updates = students.map((s) => ({ activityId: selectedActivity.id, studentId: s.id, delivered }));

    // Atualiza estado local imediatamente
    setOffering((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        activities: prev.activities.map((a) => {
          if (a.id !== selectedActivity.id) return a;
          const updatedMap = new Map(a.studentActivities.map((sa) => [sa.studentId, sa]));
          for (const s of students) {
            const existing = updatedMap.get(s.id);
            updatedMap.set(s.id, existing ? { ...existing, delivered } : { id: "", activityId: a.id, studentId: s.id, delivered });
          }
          return { ...a, studentActivities: Array.from(updatedMap.values()) };
        }),
      };
    });
    setSelectedActivity((prev) => {
      if (!prev) return prev;
      const updatedMap = new Map(prev.studentActivities.map((sa) => [sa.studentId, sa]));
      for (const s of students) {
        const existing = updatedMap.get(s.id);
        updatedMap.set(s.id, existing ? { ...existing, delivered } : { id: "", activityId: prev.id, studentId: s.id, delivered });
      }
      return { ...prev, studentActivities: Array.from(updatedMap.values()) };
    });

    try {
      const res = await fetch("/api/student-activities/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updates }),
      });
      if (!res.ok) throw new Error();
    } catch {
      toast.error("Não foi possível salvar as entregas");
      await fetchDetail(offeringId);
    }
  };

  const students = [...(offering?.class.students ?? [])].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  const activities = offering?.activities ?? [];

  return (
    <div className="space-y-6">
      <Suspense fallback={null}>
        <SearchParamsHandler onNewAction={() => { setForm({ name: "", dueDate: "" }); setDialogOfferingId(""); setIsDialogOpen(true); }} />
      </Suspense>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Atividades</h2>
          <p className="text-muted-foreground">Atividades e entregas por oferta</p>
        </div>
        {offeringId && (
          <Button onClick={() => setIsDialogOpen(true)} className="gap-2 h-10">
            <Plus className="h-4 w-4" />
            Nova Atividade
          </Button>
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
            <ListTodo className="h-10 w-10 mx-auto text-muted-foreground" />
            <p className="text-muted-foreground">Selecione uma oferta para ver as atividades</p>
          </CardContent>
        </Card>
      ) : isLoadingDetail ? (
        <Card><CardContent className="py-8"><p className="text-muted-foreground">Carregando...</p></CardContent></Card>
      ) : activities.length === 0 ? (
        <Card><CardContent className="py-8 text-center text-muted-foreground">Nenhuma atividade cadastrada.</CardContent></Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {activities.map((activity) => {
            const totalDelivered = activity.studentActivities.filter((sa) => sa.delivered).length;
            const total = students.length;
            return (
              <Card key={activity.id} className="cursor-pointer transition-shadow hover:shadow-md" onClick={() => setSelectedActivity(activity)}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium leading-tight">{activity.name}</p>
                    <Button
                      size="sm" variant="ghost"
                      className="h-7 w-7 p-0 shrink-0 text-muted-foreground hover:text-destructive"
                      onClick={(e) => { e.stopPropagation(); setDeleteId(activity.id); }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  {activity.dueDate && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {new Date(activity.dueDate).toLocaleDateString("pt-BR")}
                    </div>
                  )}
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <Users className="h-3.5 w-3.5" />
                      {totalDelivered}/{total} entregues
                    </span>
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <CheckCheck className="h-3.5 w-3.5" />
                      {total > 0 ? `${Math.round((totalDelivered / total) * 100)}%` : "0%"}
                    </span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-1.5">
                    <div className="bg-primary h-1.5 rounded-full transition-all" style={{ width: total > 0 ? `${(totalDelivered / total) * 100}%` : "0%" }} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Sheet de entregas */}
      <Sheet open={!!selectedActivity} onOpenChange={(open) => { if (!open) { setSelectedActivity(null); setShowOnlyPending(false); setOpenNotes({}); setNotesDraft({}); } }}>
        <SheetContent side="right" className="w-full sm:max-w-md flex flex-col">
          <SheetHeader>
            <SheetTitle>{selectedActivity?.name}</SheetTitle>
            <SheetDescription>Marque os alunos que entregaram esta atividade</SheetDescription>
          </SheetHeader>
          <Separator className="my-2" />
          {students.length > 0 && selectedActivity && (() => {
            const allDelivered = students.every((s) => isDelivered(selectedActivity, s.id));
            const pendingCount = students.filter((s) => !isDelivered(selectedActivity, s.id)).length;
            const visibleStudents = showOnlyPending
              ? students.filter((s) => !isDelivered(selectedActivity, s.id))
              : students;
            return (
              <>
                <div className="flex items-center justify-between px-1 mb-1">
                  <label className="flex items-center gap-3 rounded-lg px-3 py-2 cursor-pointer hover:bg-muted/50 flex-1">
                    <Checkbox
                      checked={allDelivered}
                      onCheckedChange={(checked) => {
                        if (checked === true) setConfirmSelectAll(true);
                        else void handleToggleAll(false);
                      }}
                      className="h-5 w-5 shrink-0"
                    />
                    <span className="text-sm font-semibold text-muted-foreground">Selecionar todos</span>
                  </label>
                  <Button
                    size="sm"
                    variant={showOnlyPending ? "default" : "outline"}
                    className="gap-1.5 h-8 text-xs shrink-0"
                    onClick={() => setShowOnlyPending((v) => !v)}
                  >
                    <Filter className="h-3.5 w-3.5" />
                    Pendentes{pendingCount > 0 && ` (${pendingCount})`}
                  </Button>
                </div>
                <div className="flex-1 overflow-y-auto space-y-1 pr-1">
                  {visibleStudents.map((student) => {
                    const delivered = isDelivered(selectedActivity, student.id);
                    const existingNote = getNotes(selectedActivity, student.id);
                    const isNoteOpen = openNotes[student.id] ?? false;
                    const draftKey = `${selectedActivity.id}:${student.id}`;
                    const draftValue = notesDraft[draftKey] ?? existingNote;
                    return (
                      <div key={student.id} className="rounded-lg hover:bg-muted/50 transition-colors">
                        <div className="flex items-center gap-3 px-3 py-3">
                          <Checkbox
                            checked={delivered}
                            onCheckedChange={(checked) => void handleToggleDelivery(selectedActivity.id, student.id, checked === true)}
                            className="h-5 w-5 shrink-0"
                          />
                          <span className="text-sm font-medium flex-1">{student.name}</span>
                          {delivered && <Badge variant="outline" className="text-xs text-green-600 border-green-400">Entregue</Badge>}
                          <Button
                            size="sm"
                            variant="ghost"
                            className={`h-7 w-7 p-0 shrink-0 ${existingNote ? "text-primary" : "text-muted-foreground"}`}
                            title="Observação"
                            onClick={() => {
                              setOpenNotes((prev) => ({ ...prev, [student.id]: !prev[student.id] }));
                              if (!openNotes[student.id]) {
                                setNotesDraft((prev) => ({ ...prev, [draftKey]: existingNote }));
                              }
                            }}
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                        {isNoteOpen && (
                          <div className="px-3 pb-3 space-y-1.5">
                            <Textarea
                              placeholder="Observação opcional..."
                              className="text-sm min-h-[60px] resize-none"
                              value={draftValue}
                              onChange={(e) => setNotesDraft((prev) => ({ ...prev, [draftKey]: e.target.value }))}
                            />
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs"
                                onClick={() => {
                                  setNotesDraft((prev) => ({ ...prev, [draftKey]: existingNote }));
                                  setOpenNotes((prev) => ({ ...prev, [student.id]: false }));
                                }}
                              >
                                Cancelar
                              </Button>
                              <Button
                                size="sm"
                                className="h-7 text-xs"
                                onClick={() => {
                                  void handleSaveNote(selectedActivity.id, student.id, draftValue);
                                  setOpenNotes((prev) => ({ ...prev, [student.id]: false }));
                                }}
                              >
                                Salvar
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {visibleStudents.length === 0 && (
                    <p className="text-center text-muted-foreground py-8 text-sm">
                      {showOnlyPending ? "Todos os alunos já entregaram." : "Nenhum aluno nesta turma."}
                    </p>
                  )}
                </div>
              </>
            );
          })()}
          {students.length === 0 && <p className="text-center text-muted-foreground py-8 text-sm">Nenhum aluno nesta turma.</p>}
          {selectedActivity && (
            <>
              <Separator className="my-2" />
              <div className="text-sm text-muted-foreground text-center pb-2">
                {selectedActivity.studentActivities.filter((sa) => sa.delivered).length} de {students.length} alunos entregaram
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Dialogs */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova Atividade</DialogTitle>
            <DialogDescription>Preencha os dados da atividade</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { void handleCreate(e); }} className="space-y-4">
            {!offeringId && (
              <div className="space-y-2">
                <Label htmlFor="ativ-offering">Oferta *</Label>
                <Select value={dialogOfferingId} onValueChange={setDialogOfferingId} disabled={isLoadingOfferings}>
                  <SelectTrigger id="ativ-offering">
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
              <Label htmlFor="ativ-name">Nome *</Label>
              <Input id="ativ-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex: Lista de exercícios 1..." />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ativ-date">Data de entrega (opcional)</Label>
              <Input id="ativ-date" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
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

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
        onConfirm={() => { void handleDelete(); }}
        title="Excluir atividade"
        description="Tem certeza? Todos os registros de entrega serão removidos."
      />

      <ConfirmDialog
        open={confirmSelectAll}
        onOpenChange={setConfirmSelectAll}
        onConfirm={() => { void handleToggleAll(true); }}
        title="Marcar todos como entregue"
        description="Tem certeza que quer marcar todos os alunos como entregue?"
      />
    </div>
  );
}
