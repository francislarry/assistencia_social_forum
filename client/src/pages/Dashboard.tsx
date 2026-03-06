import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import {
  Building2,
  Users,
  DollarSign,
  AlertTriangle,
  BedDouble,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import { useLocation } from "wouter";
import { FonteOficialAviso } from "@/components/FonteOficialAviso";

const COLORS = [
  "oklch(0.42 0.13 243)",
  "oklch(0.58 0.15 160)",
  "oklch(0.65 0.18 55)",
  "oklch(0.55 0.18 310)",
  "oklch(0.52 0.2 25)",
  "oklch(0.48 0.14 200)",
  "oklch(0.60 0.12 280)",
  "oklch(0.55 0.16 130)",
];

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(value);
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("pt-BR").format(value);
}

function getDaysUntil(date: Date | string | null | undefined): number | null {
  if (!date) return null;
  const d = new Date(date);
  const now = new Date();
  return Math.ceil((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function AlertBadge({ days }: { days: number | null }) {
  if (days === null) return null;
  if (days < 0) return <Badge variant="destructive">Vencido</Badge>;
  if (days <= 30) return <Badge className="bg-red-100 text-red-700 border-red-200">≤ 30 dias</Badge>;
  if (days <= 60) return <Badge className="bg-orange-100 text-orange-700 border-orange-200">≤ 60 dias</Badge>;
  return <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">≤ 90 dias</Badge>;
}

export default function Dashboard() {
  const { data: stats, isLoading } = trpc.dashboard.stats.useQuery();
  const [, setLocation] = useLocation();

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-muted rounded w-2/3 mb-3" />
                <div className="h-8 bg-muted rounded w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const { totals, porRegiao, porProtecao, porTipologia, porSas, alertas } = stats;

  // Usar porSas quando porRegiao está vazio (planilha de transparência só tem coluna SAS)
  const regiaoDataFromRegiao = porRegiao
    .filter((r) => r.regiao && r.regiao !== "0")
    .map((r) => ({
      name: r.regiao ?? "",
      servicos: Number(r.total),
      repasse: Number(r.repasse ?? 0),
    }));
  const totalRegiaoServicos = regiaoDataFromRegiao.reduce((s, r) => s + r.servicos, 0);
  const totalSasServicos = porSas.reduce((s, r) => s + Number(r.total), 0);
  const regiaoData = totalSasServicos > totalRegiaoServicos
    ? porSas
        .filter((s) => s.sas && s.sas !== "0")
        .slice(0, 15)
        .map((s) => ({
          name: (s.sas ?? "")
            .replace(/^SUPERVISÃO DE SERVIÇOS DE ABRANGÊNCIA MUNICIPAL$/i, "ABRANG. MUNICIPAL")
            .replace(/^CPAS - COORDENADORIA DE PRONTO ATENDIMENTO SOCIAL$/i, "CPAS")
            .replace(/^NÚCLEO DE DESENVOLVIMENTO SOCIAL$/i, "NÚCLEO DS"),
          servicos: Number(s.total),
          repasse: Number(s.repasse ?? 0),
        }))
    : regiaoDataFromRegiao;

  const protecaoData = porProtecao
    .filter((p) => p.redeProtecao)
    .map((p) => ({
      name: p.redeProtecao ?? "",
      value: Number(p.total),
      vagas: Number(p.vagas ?? 0),
    }));

  const tipologiaData = porTipologia
    .filter((t) => t.tipologia)
    .slice(0, 8)
    .map((t) => ({
      name: (t.tipologia ?? "").replace(/^SERVIÇO DE /i, "").replace(/^CENTRO DE /i, "").slice(0, 40),
      value: Number(t.total),
    }));

  return (
    <div className="p-6 space-y-6 max-w-[1400px]">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Visão geral das parcerias e serviços da assistência social
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-primary shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Total de Serviços</p>
                <p className="text-3xl font-bold text-foreground mt-1">
                  {formatNumber(Number(totals?.totalServicos ?? 0))}
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Building2 className="w-5 h-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-chart-2 shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Total de Vagas</p>
                <p className="text-3xl font-bold text-foreground mt-1">
                  {formatNumber(Number(totals?.totalVagas ?? 0))}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {formatNumber(Number(totals?.totalVagasNoite ?? 0))} vagas noite
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center">
                <Users className="w-5 h-5 text-emerald-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-chart-3 shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Repasse Mensal Total</p>
                <p className="text-2xl font-bold text-foreground mt-1">
                  {formatCurrency(Number(totals?.totalRepasse ?? 0))}
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-destructive shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Alertas de Vencimento</p>
                <p className="text-3xl font-bold text-foreground mt-1">{alertas.length}</p>
                <p className="text-xs text-muted-foreground mt-1">contratos em até 90 dias</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-500" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Serviços por Região */}
        <Card className="lg:col-span-2 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              Serviços por Região
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={regiaoData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.004 286.32)" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value, name) =>
                    name === "repasse" ? [formatCurrency(Number(value)), "Repasse"] : [value, "Serviços"]
                  }
                  contentStyle={{ fontSize: 12, borderRadius: 8 }}
                />
                <Bar dataKey="servicos" fill="oklch(0.42 0.13 243)" radius={[4, 4, 0, 0]} name="Serviços" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Distribuição por Rede de Proteção */}
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Rede de Proteção</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={protecaoData}
                  cx="50%"
                  cy="45%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {protecaoData.map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => [formatNumber(Number(value)), "Serviços"]}
                  contentStyle={{ fontSize: 12, borderRadius: 8 }}
                />
                <Legend
                  formatter={(value) => <span style={{ fontSize: 11 }}>{value}</span>}
                  iconSize={10}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Tipologias + Alertas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Tipologias */}
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Principais Tipologias</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {tipologiaData.map((t, i) => {
                const max = tipologiaData[0]?.value ?? 1;
                const pct = Math.round((t.value / max) * 100);
                return (
                  <div key={i} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-foreground truncate max-w-[75%]" title={t.name}>{t.name}</span>
                      <span className="font-semibold text-muted-foreground ml-2">{t.value}</span>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, background: COLORS[i % COLORS.length] }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Alertas de Vencimento */}
        <Card className="shadow-sm">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-destructive" />
              Contratos a Vencer
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              className="text-xs h-7"
              onClick={() => setLocation("/alertas")}
            >
              Ver todos <ArrowRight className="w-3 h-3 ml-1" />
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-[230px] overflow-y-auto pr-1">
              {alertas.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  Nenhum contrato vencendo nos próximos 90 dias.
                </p>
              ) : (
                alertas.slice(0, 8).map((a) => {
                  const days = getDaysUntil(a.terminoVigencia);
                  return (
                    <div
                      key={a.id}
                      className="flex items-start gap-3 p-2.5 rounded-lg border border-border hover:bg-muted/50 cursor-pointer transition-colors"
                      onClick={() => setLocation(`/servicos/${a.id}`)}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-foreground truncate">
                          {a.nomeFantasia || a.osc || "—"}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">{a.sas}</p>
                      </div>
                      <AlertBadge days={days} />
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Repasse por SAS */}
      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">Repasse Mensal por SAS (Top 15)</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart
              data={porSas.filter((s) => s.sas).map((s) => ({
                name: s.sas ?? "",
                repasse: Number(s.repasse ?? 0),
                servicos: Number(s.total),
              }))}
              margin={{ top: 5, right: 10, left: 30, bottom: 60 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.004 286.32)" />
              <XAxis dataKey="name" tick={{ fontSize: 9 }} angle={-40} textAnchor="end" interval={0} />
              <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`} />
              <Tooltip
                formatter={(value) => [formatCurrency(Number(value)), "Repasse"]}
                contentStyle={{ fontSize: 12, borderRadius: 8 }}
              />
              <Bar dataKey="repasse" fill="oklch(0.58 0.15 160)" radius={[4, 4, 0, 0]} name="Repasse" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <FonteOficialAviso />
    </div>
  );
}
