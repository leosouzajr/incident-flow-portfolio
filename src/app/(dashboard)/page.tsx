"use client";

import { useMemo } from "react";
import { useData } from "@/hooks/useData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { AlertTriangle, Users, CalendarDays, Tag } from "lucide-react";
import { GettingStartedPanel } from "@/components/common/GettingStartedPanel";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  LineChart,
  Line,
  CartesianGrid,
} from "recharts";

const CHART_COLORS = ["#ef4444", "#3b82f6", "#eab308", "#6b7280", "#22c55e"];

export default function DashboardPage() {
  const { students, classes, occurrences, occurrenceTypes, isLoading, error } = useData();

  // ── cards de resumo ───────────────────────────────────────────────────────
  const summaryCards = useMemo(() => {
    const now = new Date();
    const thisMonth = occurrences.filter((occ) => {
      const d = new Date(occ.date);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    });

    const affectedStudents = new Set(occurrences.map((o) => o.studentId)).size;

    const typeCounts = new Map<string, number>();
    occurrences.forEach((occ) => {
      typeCounts.set(occ.typeId, (typeCounts.get(occ.typeId) ?? 0) + 1);
    });
    const topTypeId = [...typeCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    const topType = occurrenceTypes.find((t) => t.id === topTypeId);

    return {
      total: occurrences.length,
      thisMonth: thisMonth.length,
      affectedStudents,
      affectedPct: students.length > 0 ? Math.round((affectedStudents / students.length) * 100) : 0,
      topType: topType?.name ?? "—",
    };
  }, [occurrences, occurrenceTypes, students]);

  // ── dados dos gráficos ────────────────────────────────────────────────────
  const donutData = useMemo(() => {
    const countMap = new Map<string, number>();
    occurrences.forEach((occ) => {
      countMap.set(occ.typeId, (countMap.get(occ.typeId) ?? 0) + 1);
    });
    return occurrenceTypes
      .filter((ot) => countMap.has(ot.id))
      .map((ot, index) => ({ name: ot.name, value: countMap.get(ot.id) ?? 0, fill: CHART_COLORS[index % CHART_COLORS.length] }));
  }, [occurrences, occurrenceTypes]);

  const barData = useMemo(() => {
    const countMap = new Map<string, number>();
    occurrences.forEach((occ) => {
      countMap.set(occ.classId, (countMap.get(occ.classId) ?? 0) + 1);
    });
    return classes
      .filter((cls) => countMap.has(cls.id))
      .map((cls) => ({ name: cls.name, total: countMap.get(cls.id) ?? 0 }))
      .sort((a, b) => b.total - a.total);
  }, [occurrences, classes]);

  const lineData = useMemo(() => {
    const countMap = new Map<string, { label: string; total: number; timestamp: number }>();
    occurrences.forEach((occ) => {
      const d = new Date(occ.date);
      const label = format(d, "MMM/yy", { locale: ptBR });
      const timestamp = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
      if (countMap.has(label)) {
        countMap.get(label)!.total += 1;
      } else {
        countMap.set(label, { label, total: 1, timestamp });
      }
    });
    return Array.from(countMap.values())
      .sort((a, b) => a.timestamp - b.timestamp)
      .map(({ label, total }) => ({ name: label, total }));
  }, [occurrences]);

  if (isLoading) {
    return (
      <Card>
        <CardHeader><CardTitle>Dashboard</CardTitle></CardHeader>
        <CardContent><p className="text-muted-foreground">Carregando...</p></CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader><CardTitle>Dashboard</CardTitle></CardHeader>
        <CardContent><p className="text-destructive">{error}</p></CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
        <p className="text-muted-foreground">Visão geral das ocorrências disciplinares</p>
      </div>

      <GettingStartedPanel />

      {/* Cards de resumo */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6 flex flex-col gap-2">
            <div className="flex items-center gap-2 text-muted-foreground">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-sm">Total de ocorrências</span>
            </div>
            <p className="text-3xl font-bold">{summaryCards.total}</p>
            <p className="text-xs text-muted-foreground">desde o início</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex flex-col gap-2">
            <div className="flex items-center gap-2 text-muted-foreground">
              <CalendarDays className="h-4 w-4" />
              <span className="text-sm">Este mês</span>
            </div>
            <p className="text-3xl font-bold">{summaryCards.thisMonth}</p>
            <p className="text-xs text-muted-foreground">
              {format(new Date(), "MMMM 'de' yyyy", { locale: ptBR })}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex flex-col gap-2">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Users className="h-4 w-4" />
              <span className="text-sm">Alunos afetados</span>
            </div>
            <p className="text-3xl font-bold">{summaryCards.affectedStudents}</p>
            <p className="text-xs text-muted-foreground">
              {summaryCards.affectedPct}% do total de alunos
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex flex-col gap-2">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Tag className="h-4 w-4" />
              <span className="text-sm">Tipo mais frequente</span>
            </div>
            <p className="text-xl font-bold leading-tight">{summaryCards.topType}</p>
            <p className="text-xs text-muted-foreground">entre todos os registros</p>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos */}
      {occurrences.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Nenhuma ocorrência registrada ainda.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Ocorrências por tipo</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                  <Pie
                    data={donutData}
                    dataKey="value"
                    nameKey="name"
                    cx="38%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={2}
                    label={({ percent }) => `${Math.round((percent ?? 0) * 100)}%`}
                    labelLine={false}
                  >
                    {donutData.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend
                    layout="vertical"
                    align="right"
                    verticalAlign="middle"
                    wrapperStyle={{ fontSize: 12, lineHeight: "20px" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Ocorrências por turma</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={barData} layout="vertical">
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="total" fill="hsl(var(--primary))" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Ocorrências por mês</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={lineData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="total" stroke="hsl(var(--primary))" dot={true} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
