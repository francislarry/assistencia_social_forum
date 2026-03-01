import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { AlertTriangle, Eye, Calendar } from "lucide-react";

function formatDate(d: Date | string | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("pt-BR");
}

function getDaysUntil(date: Date | string | null | undefined): number | null {
  if (!date) return null;
  return Math.ceil((new Date(date).getTime() - Date.now()) / 86400000);
}

function AlertBadge({ days }: { days: number | null }) {
  if (days === null) return null;
  if (days < 0) return <Badge variant="destructive">Vencido há {Math.abs(days)} dias</Badge>;
  if (days <= 30) return <Badge className="bg-red-100 text-red-700 border-red-200">Vence em {days} dias</Badge>;
  if (days <= 60) return <Badge className="bg-orange-100 text-orange-700 border-orange-200">Vence em {days} dias</Badge>;
  return <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">Vence em {days} dias</Badge>;
}

export default function Alertas() {
  const [, setLocation] = useLocation();
  const [prazo, setPrazo] = useState("90");

  const { data: stats, isLoading } = trpc.dashboard.stats.useQuery();

  const alertas = stats?.alertas ?? [];

  const filtered = alertas.filter((a) => {
    const days = getDaysUntil(a.terminoVigencia);
    if (days === null) return false;
    return days <= parseInt(prazo);
  });

  const vencidos = filtered.filter((a) => (getDaysUntil(a.terminoVigencia) ?? 0) < 0);
  const ate30 = filtered.filter((a) => { const d = getDaysUntil(a.terminoVigencia) ?? 0; return d >= 0 && d <= 30; });
  const ate60 = filtered.filter((a) => { const d = getDaysUntil(a.terminoVigencia) ?? 0; return d > 30 && d <= 60; });
  const ate90 = filtered.filter((a) => { const d = getDaysUntil(a.terminoVigencia) ?? 0; return d > 60 && d <= 90; });

  return (
    <div className="p-6 space-y-5 max-w-[1200px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-destructive" />
            Alertas de Vencimento
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Contratos próximos do término de vigência
          </p>
        </div>
        <Select value={prazo} onValueChange={setPrazo}>
          <SelectTrigger className="w-44 h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="30">Até 30 dias</SelectItem>
            <SelectItem value="60">Até 60 dias</SelectItem>
            <SelectItem value="90">Até 90 dias</SelectItem>
            <SelectItem value="180">Até 180 dias</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-destructive shadow-sm">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Vencidos</p>
            <p className="text-3xl font-bold text-destructive mt-1">{vencidos.length}</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-red-400 shadow-sm">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Até 30 dias</p>
            <p className="text-3xl font-bold text-red-600 mt-1">{ate30.length}</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-orange-400 shadow-sm">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">31 a 60 dias</p>
            <p className="text-3xl font-bold text-orange-600 mt-1">{ate60.length}</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-yellow-400 shadow-sm">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">61 a 90 dias</p>
            <p className="text-3xl font-bold text-yellow-600 mt-1">{ate90.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Lista */}
      {isLoading ? (
        <div className="space-y-2">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-20 bg-muted rounded-lg animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="shadow-sm">
          <CardContent className="py-16 text-center">
            <p className="text-muted-foreground">Nenhum contrato vencendo no prazo selecionado.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((a) => {
            const days = getDaysUntil(a.terminoVigencia);
            return (
              <Card
                key={a.id}
                className={`shadow-sm border-l-4 cursor-pointer hover:shadow-md transition-shadow ${
                  days !== null && days < 0 ? "border-l-destructive" :
                  days !== null && days <= 30 ? "border-l-red-400" :
                  days !== null && days <= 60 ? "border-l-orange-400" : "border-l-yellow-400"
                }`}
                onClick={() => setLocation(`/servicos/${a.id}`)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-semibold text-foreground truncate">
                          {a.nomeFantasia || "Sem nome fantasia"}
                        </h3>
                        <AlertBadge days={days} />
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 truncate">{a.osc}</p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          Término: {formatDate(a.terminoVigencia)}
                        </span>
                        <Badge variant="outline" className="text-xs">{a.regiao}</Badge>
                        <span>{a.sas}</span>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 shrink-0"
                      onClick={(e) => { e.stopPropagation(); setLocation(`/servicos/${a.id}`); }}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
