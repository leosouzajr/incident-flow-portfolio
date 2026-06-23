"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { School } from "lucide-react";

interface SchoolOption {
  id: string;
  name: string;
}

export default function EscolaSetupPage() {
  const { update } = useSession();
  const [schools, setSchools] = useState<SchoolOption[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mode, setMode] = useState<"list" | "manual">("list");
  const [manualName, setManualName] = useState("");

  useEffect(() => {
    void fetch("/api/schools")
      .then((r) => r.json())
      .then((data: SchoolOption[]) => setSchools(data))
      .catch(() => toast.error("Não foi possível carregar as escolas"))
      .finally(() => setLoading(false));
  }, []);

  const handleConfirmFromList = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch("/api/auth/select-school", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ schoolId: selected }),
      });
      if (!res.ok) throw new Error();
      await update({ schoolId: selected });
      window.location.replace("/");
    } catch {
      toast.error("Não foi possível salvar a escola");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmManual = async () => {
    const name = manualName.trim();
    if (name.length < 3) {
      toast.error("Nome deve ter ao menos 3 caracteres");
      return;
    }
    setSaving(true);
    try {
      const createRes = await fetch("/api/schools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!createRes.ok) {
        const data = (await createRes.json()) as { error?: string };
        toast.error(data.error ?? "Não foi possível cadastrar a escola");
        return;
      }
      const school = (await createRes.json()) as SchoolOption;

      const selectRes = await fetch("/api/auth/select-school", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ schoolId: school.id }),
      });
      if (!selectRes.ok) throw new Error();
      await update({ schoolId: school.id });
      window.location.replace("/");
    } catch {
      toast.error("Não foi possível salvar a escola");
    } finally {
      setSaving(false);
    }
  };

  const switchToManual = () => {
    setSelected(null);
    setMode("manual");
  };

  const switchToList = () => {
    setManualName("");
    setMode("list");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-2">
          <div className="flex justify-center">
            <School className="h-10 w-10 text-primary" />
          </div>
          <CardTitle className="text-2xl">Selecione sua escola</CardTitle>
          <CardDescription>
            Você precisará fazer isso apenas uma vez. Todos os seus dados serão vinculados à escola selecionada.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {mode === "list" ? (
            <>
              {loading ? (
                <p className="text-center text-muted-foreground py-4">Carregando...</p>
              ) : (
                <div className="space-y-2">
                  {schools.map((school) => (
                    <button
                      key={school.id}
                      onClick={() => setSelected(school.id)}
                      className={`w-full text-left rounded-lg border px-4 py-3 text-sm transition-colors ${
                        selected === school.id
                          ? "border-primary bg-primary/5 font-medium"
                          : "border-border hover:border-primary/50 hover:bg-muted/50"
                      }`}
                    >
                      {school.name}
                    </button>
                  ))}
                </div>
              )}
              <Button
                className="w-full"
                disabled={!selected || saving}
                onClick={() => void handleConfirmFromList()}
              >
                {saving ? "Salvando..." : "Confirmar"}
              </Button>
              <button
                onClick={switchToManual}
                className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Minha escola não está na lista
              </button>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="school-name">Nome da escola</Label>
                <Input
                  id="school-name"
                  placeholder="Ex: E.E. João da Silva"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  disabled={saving}
                />
              </div>
              <Button
                className="w-full"
                disabled={manualName.trim().length < 3 || saving}
                onClick={() => void handleConfirmManual()}
              >
                {saving ? "Salvando..." : "Cadastrar e confirmar"}
              </Button>
              <button
                onClick={switchToList}
                className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Voltar para a lista
              </button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
