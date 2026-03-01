import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, FileText, TrendingUp, Calendar } from "lucide-react";
import { FonteOficialAviso } from "@/components/FonteOficialAviso";

function formatCurrency(value: number | null | undefined) {
  if (value == null) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(value);
}

function formatDate(val: Date | string | null | undefined) {
  if (!val) return "—";
  const d = new Date(val);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR");
}

function getDaysUntil(val: Date | string | null | undefined) {
  if (!val) return null;
  const d = new Date(val);
  const hoje = new Date();
  return Math.ceil((d.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
}

export default function ContratosDashboard() {
  const [, setLocation] = useLocation();
  const { data: stats, isLoading } = trpc.contratos.dashboardStats.useQuery();

  if (isLoading) {
    return (
      <div className="p-6 space-y-5">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 w-full" />)}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const alertasVencidos = stats?.alertas.filter(a => {
    const d = getDaysUntil(a.terminoVigencia);
    return d !== null && d < 0;
  }) ?? [];

  const alertasProximos = stats?.alertas.filter(a => {
    const d = getDaysUntil(a.terminoVigencia);
    return d !== null && d >= 0;
  }) ?? [];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard — Contratos Administrativos</h1>
        <p className="text-sm text-muted-foreground mt-1">Visão geral dos contratos da SMADS</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Total de Contratos</p>
                <p className="text-3xl font-bold mt-1">{stats?.totals.totalContratos ?? "—"}</p>
              </div>
              <FileText className="h-8 w-8 text-primary/30" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Valor Total</p>
                <p className="text-2xl font-bold mt-1 text-primary">{formatCurrency(stats?.totals.valorTotal)}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-primary/30" />
            </div>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:ring-2 hover:ring-amber-400/50 transition-all"
          onClick={() => setLocation("/contratos?vigencia=todos")}
          title="Ver contratos vencendo em breve"
        >
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Vencendo em 90 dias</p>
                <p className="text-3xl font-bold mt-1 text-amber-600">{alertasProximos.length}</p>
              </div>
              <Calendar className="h-8 w-8 text-amber-400/40" />
            </div>
            <p className="text-xs text-muted-foreground mt-2">Clique para ver</p>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:ring-2 hover:ring-destructive/50 transition-all"
          onClick={() => setLocation("/contratos?vigencia=vencidos")}
          title="Ver contratos vencidos"
        >
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Vencidos</p>
                <p className="text-3xl font-bold mt-1 text-destructive">{alertasVencidos.length}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-destructive/30" />
            </div>
            <p className="text-xs text-muted-foreground mt-2">Clique para ver</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Por Tipo de Objeto */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Por Tipo de Objeto</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {stats?.porTipoObjeto.map((item) => (
                <div key={item.tipoObjeto} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <Badge variant="outline" className="text-xs shrink-0">{item.tipoObjeto || "Não informado"}</Badge>
                    <span className="text-xs text-muted-foreground shrink-0">{item.total} contratos</span>
                  </div>
                  <span className="text-xs font-medium text-right shrink-0">{formatCurrency(item.valor)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Por Ano */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Por Ano</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats?.porAno.map((item) => {
                const maxValor = Math.max(...(stats?.porAno.map(a => Number(a.valor) || 0) ?? [1]));
                const pct = maxValor > 0 ? ((Number(item.valor) || 0) / maxValor) * 100 : 0;
                return (
                  <div key={item.ano} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{item.ano}</span>
                      <span className="text-muted-foreground text-xs">{item.total} contratos · {formatCurrency(item.valor)}</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alertas de vencimento */}
      {stats?.alertas && stats.alertas.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Contratos Vencidos ou Vencendo em 90 dias
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {stats.alertas.map((a) => {
                const days = getDaysUntil(a.terminoVigencia);
                const isVencido = days !== null && days < 0;
                const isUrgente = days !== null && days >= 0 && days <= 30;
                return (
                  <div
                    key={a.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg border cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => setLocation(`/contratos/${a.id}`)}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{a.empresa || "—"}</p>
                      <p className="text-xs text-muted-foreground truncate">{a.objetoEspecifico || a.objetoDetalhado || "—"}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-muted-foreground">{formatDate(a.terminoVigencia)}</span>
                      <Badge variant={isVencido ? "destructive" : isUrgente ? "destructive" : "secondary"} className="text-xs">
                        {isVencido ? `Vencido há ${Math.abs(days!)}d` : `${days}d`}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
      <FonteOficialAviso />
    </div>
  );
}
