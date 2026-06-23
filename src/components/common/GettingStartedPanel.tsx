"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import { useData } from "@/hooks/useData";
import {
  CheckCircle2,
  Users,
  BookOpen,
  Package,
  ClipboardCheck,
  FileText,
  School,
  AlertTriangle,
  ChevronDown,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const hiddenKey = (uid: string) => `getting-started-hidden-${uid}`;
const collapsedKey = (uid: string) => `getting-started-collapsed-${uid}`;

async function fetchCount(url: string): Promise<number> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) return 0;
  const data = await res.json();
  return Array.isArray(data) ? data.length : 0;
}

type Step = {
  id: number;
  title: string;
  description: string;
  icon: React.ElementType;
  href: string;
  cta: string;
  done: boolean;
};

export function GettingStartedPanel() {
  const { data: session } = useSession();
  const uid = session?.user?.id ?? "guest";
  const [hidden, setHidden] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setHidden(localStorage.getItem(hiddenKey(uid)) === "true");
    setCollapsed(localStorage.getItem(collapsedKey(uid)) === "true");
    setMounted(true);
  }, [uid]);

  const { classes, students, occurrences } = useData();

  const { data: disciplinesCount = 0 } = useQuery({
    queryKey: ["disciplines-count"],
    queryFn: () => fetchCount("/api/disciplines"),
    staleTime: 0,
  });

  const { data: offeringsCount = 0 } = useQuery({
    queryKey: ["offerings-count"],
    queryFn: () => fetchCount("/api/offerings"),
    staleTime: 0,
  });

  const { data: activitiesCount = 0 } = useQuery({
    queryKey: ["activities-count"],
    queryFn: () => fetchCount("/api/activities"),
    staleTime: 0,
  });

  const { data: assessmentsCount = 0 } = useQuery({
    queryKey: ["assessments-count"],
    queryFn: () => fetchCount("/api/assessments"),
    staleTime: 0,
  });

  const steps: Step[] = [
    {
      id: 1,
      title: "Adicione uma turma",
      description:
        "Crie a primeira turma do ano letivo informando série, ano e identificação.",
      icon: School,
      href: "/classes?action=new",
      cta: "Criar turma",
      done: classes.length > 0,
    },
    {
      id: 2,
      title: "Adicione os alunos da turma",
      description:
        "Cadastre os alunos manualmente ou importe uma planilha com a lista completa.",
      icon: Users,
      href: "/students?action=choice",
      cta: "Adicionar alunos",
      done: students.length > 0,
    },
    {
      id: 3,
      title: "Adicione uma disciplina",
      description:
        "Defina pelo menos uma disciplina que será lecionada, com nome, código e carga horária.",
      icon: BookOpen,
      href: "/disciplinas?action=new",
      cta: "Criar disciplina",
      done: disciplinesCount > 0,
    },
    {
      id: 4,
      title: "Adicione uma oferta",
      description:
        "Vincule uma disciplina a uma turma e que você irá gerenciar no período.",
      icon: Package,
      href: "/ofertas?action=new",
      cta: "Criar oferta",
      done: offeringsCount > 0,
    },
    {
      id: 5,
      title: "Crie atividades e acompanhe entregas",
      description:
        "Lance atividades para a turma e registre quem entregou para acompanhar o engajamento.",
      icon: ClipboardCheck,
      href: "/atividades?action=new",
      cta: "Criar atividade",
      done: activitiesCount > 0,
    },
    {
      id: 6,
      title: "Adicione provas e lance notas",
      description:
        "Cadastre as provas do bimestre e insira as notas dos alunos para gerar boletins.",
      icon: FileText,
      href: "/notas/avaliacoes?action=new",
      cta: "Criar prova",
      done: assessmentsCount > 0,
    },
    {
      id: 7,
      title: "Registre ocorrências disciplinares",
      description:
        "Cadastre tipos de ocorrências e registre ocorrências disciplinares para alunos da sua escola.",
      icon: AlertTriangle,
      href: "/register",
      cta: "Registrar ocorrência",
      done: occurrences.length > 0,
    },
  ];

  const completedCount = steps.filter((s) => s.done).length;
  const pct = Math.round((completedCount / steps.length) * 100);
  const currentStepId = steps.find((s) => !s.done)?.id ?? null;

  function hide() {
    localStorage.setItem(hiddenKey(uid), "true");
    setHidden(true);
  }

  function reset() {
    localStorage.removeItem(hiddenKey(uid));
    setHidden(false);
  }

  function toggleCollapsed() {
    const next = !collapsed;
    if (next) localStorage.setItem(collapsedKey(uid), "true");
    else localStorage.removeItem(collapsedKey(uid));
    setCollapsed(next);
  }

  if (!mounted || hidden) return null;

  return (
    <div className="rounded-xl border bg-card p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-xl font-bold">Primeiros passos</h3>
            <Badge
              variant="secondary"
              className="text-primary border-primary/30 bg-primary/10"
            >
              Comece aqui
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Configure o sistema em 7 passos simples para começar a registrar
            tudo da sua escola.
          </p>
        </div>

        <div className="flex items-start gap-3 shrink-0">
          {/* Progress */}
          <div className="text-right space-y-1.5">
            <p className="text-sm text-muted-foreground whitespace-nowrap">
              <span className="font-bold text-foreground">
                {completedCount} de {steps.length}
              </span>{" "}
              passos concluídos · {pct}%
            </p>
            <div className="w-48 h-2 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-primary transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {/* Toggle recolher/expandir */}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleCollapsed}
            className="h-8 w-8 shrink-0"
            aria-label={collapsed ? "Expandir painel" : "Recolher painel"}
            aria-expanded={!collapsed}
          >
            <ChevronDown
              className={cn(
                "h-4 w-4 transition-transform duration-200",
                !collapsed && "rotate-180",
              )}
            />
          </Button>
        </div>
      </div>

      {!collapsed && (
        <>
          {/* Steps grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {steps.map((step) => {
              const isActive = step.id === currentStepId;
              const Icon = step.icon;

              return (
                <div
                  key={step.id}
                  className={cn(
                    "rounded-lg border p-4 flex flex-col gap-3",
                    step.done &&
                      "border-green-200 bg-green-50/50 dark:border-green-900 dark:bg-green-950/20",
                    isActive && !step.done && "border-primary/40 bg-primary/5",
                    !step.done && !isActive && "bg-muted/30",
                  )}
                >
                  <div className="flex items-center gap-3">
                    {step.done ? (
                      <CheckCircle2 className="h-8 w-8 text-green-600 flex-shrink-0" />
                    ) : (
                      <div
                        className={cn(
                          "h-8 w-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0",
                          isActive
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {step.id}
                      </div>
                    )}
                    <span className="font-semibold leading-tight">
                      {step.title}
                    </span>
                  </div>

                  <p className="text-sm text-muted-foreground leading-relaxed flex-1">
                    {step.description}
                  </p>

                  {step.done ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex items-center gap-1.5 text-sm font-medium text-green-700 dark:text-green-400 bg-green-100 dark:bg-green-900/30 rounded-md px-3 py-1.5">
                        <CheckCircle2 className="h-4 w-4" />
                        Concluído
                      </div>
                      <Link
                        href={step.href}
                        className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors"
                      >
                        Adicionar mais
                      </Link>
                    </div>
                  ) : (
                    <Button
                      asChild
                      size="sm"
                      variant={isActive ? "default" : "outline"}
                      className="w-fit"
                    >
                      <Link href={step.href}>
                        <Icon className="h-4 w-4 mr-1.5" />
                        {step.cta}
                      </Link>
                    </Button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-1">
            <button
              onClick={hide}
              className="text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground transition-colors"
            >
              Ocultar este painel
            </button>
            <button
              onClick={reset}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Reiniciar progresso (demo)
            </button>
          </div>
        </>
      )}
    </div>
  );
}
