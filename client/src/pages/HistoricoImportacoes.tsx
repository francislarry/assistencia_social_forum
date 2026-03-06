import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { History, RotateCcw, TrendingUp, TrendingDown, Minus, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

function formatCurrency(value: number | null | undefined) {
  if (!value) return "R$ 0";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(value);
}

function formatNumber(value: number | null | undefined) {
  if (!value) return "0";
  return new Intl.NumberFormat("pt-BR").format(value);
}

function formatDate(date: Date | string | null | undefined) {
  if (!date) return "-";
  return new Date(date).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function DiffBadge({ antes, depois, tipo }: { antes: number | null; depois: number | null; tipo: "currency" | "number" }) {
  if (antes === null || depois === null) return null;
  const diff = (depois ?? 0) - (antes ?? 0);
  if (diff === 0) return <span className="text-muted-foreground text-xs flex items-center gap-1"><Minus className="w-3 h-3" /> sem alteração</span>;
  const formatted = tipo === "currency" ? formatCurrency(Math.abs(diff)) : formatNumber(Math.abs(diff));
  if (diff > 0) return <span className="text-emerald-600 text-xs font-medium flex items-center gap-1"><TrendingUp className="w-3 h-3" /> +{formatted}</span>;
  return <span className="text-red-600 text-xs font-medium flex items-center gap-1"><TrendingDown className="w-3 h-3" /> -{formatted}</span>;
}

export default function HistoricoImportacoes() {
  const { user } = useAuth();
  const [confirmRestore, setConfirmRestore] = useState<number | null>(null);
  const [restoring, setRestoring] = useState(false);

  const { data: historico, isLoading, refetch } = trpc.servicos.historico.useQuery();
  const restaurarMutation = trpc.servicos.restaurar.useMutation({
    onSuccess: (data) => {
      toast.success(`${formatNumber(data.restaurados)} registros restaurados com sucesso.`);
      refetch();
      setRestoring(false);
      setConfirmRestore(null);
    },
    onError: (err) => {
      toast.error(`Erro ao restaurar: ${err.message}`);
      setRestoring(false);
    },
  });

  if (!user || user.role !== "admin") {
    return (
      <div className="p-6 flex flex-col items-center justify-center min-h-[300px] gap-4">
        <AlertTriangle className="w-12 h-12 text-muted-foreground" />
        <p className="text-muted-foreground text-center">Esta página é restrita a administradores.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-4 bg-muted rounded w-1/3 mb-3" />
              <div className="h-3 bg-muted rounded w-2/3" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <History className="w-6 h-6 text-primary" />
          Histórico de Importações
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Registro de todas as importações de planilhas de serviços/parcerias. Apenas administradores podem ver e restaurar versões anteriores.
        </p>
      </div>

      {!historico || historico.length === 0 ? (
        <Card>
          <CardContent className="p-12 flex flex-col items-center gap-3 text-center">
            <History className="w-10 h-10 text-muted-foreground" />
            <p className="text-muted-foreground">Nenhuma importação registrada ainda.</p>
            <p className="text-xs text-muted-foreground">A partir da próxima importação de planilha, o histórico será registrado aqui automaticamente.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {historico.map((item, idx) => {
            const isFirst = idx === 0;
            const repasseDiff = (item.repasseDepois ?? 0) - (item.repasseAntes ?? 0);
            const servicosDiff = (item.servicosDepois ?? 0) - (item.servicosAntes ?? 0);
            return (
              <Card key={item.id} className={`shadow-sm ${isFirst ? "border-primary/30 bg-primary/5" : ""}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <CardTitle className="text-base font-semibold">
                          {item.nomeArquivo ?? "Planilha importada"}
                        </CardTitle>
                        {isFirst && <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">Mais recente</Badge>}
                        {item.mesReferencia && (
                          <Badge variant="outline" className="text-xs">
                            Ref: {item.mesReferencia}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Importado em {formatDate(item.createdAt)} por <strong>{item.importadoPor ?? "admin"}</strong>
                      </p>
                    </div>
                    {!isFirst && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="shrink-0 gap-1.5 text-amber-700 border-amber-300 hover:bg-amber-50"
                        onClick={() => setConfirmRestore(item.id)}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Restaurar
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Registros</p>
                      <p className="text-sm font-semibold">{formatNumber(item.servicosDepois)}</p>
                      <DiffBadge antes={item.servicosAntes} depois={item.servicosDepois} tipo="number" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Repasse Mensal</p>
                      <p className="text-sm font-semibold">{formatCurrency(item.repasseDepois)}</p>
                      <DiffBadge antes={item.repasseAntes} depois={item.repasseDepois} tipo="currency" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Inseridos</p>
                      <p className="text-sm font-semibold text-emerald-600">+{formatNumber(item.inseridos)}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Atualizados</p>
                      <p className="text-sm font-semibold text-blue-600">{formatNumber(item.atualizados)}</p>
                    </div>
                  </div>

                  {/* Alerta de variação grande no repasse */}
                  {Math.abs(repasseDiff) > 5000000 && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 p-3">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <p className="text-xs text-amber-800">
                        <strong>Variação significativa no repasse:</strong> {repasseDiff > 0 ? "aumento" : "redução"} de {formatCurrency(Math.abs(repasseDiff))} em relação ao estado anterior. Verifique se os dados estão corretos.
                      </p>
                    </div>
                  )}
                  {Math.abs(servicosDiff) > 50 && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg bg-blue-50 border border-blue-200 p-3">
                      <AlertTriangle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <p className="text-xs text-blue-800">
                        <strong>Variação significativa nos registros:</strong> {servicosDiff > 0 ? "adicionados" : "removidos"} {formatNumber(Math.abs(servicosDiff))} serviços em relação ao estado anterior.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Dialog de confirmação de restauração */}
      <AlertDialog open={confirmRestore !== null} onOpenChange={(open) => { if (!open) setConfirmRestore(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-amber-600" />
              Restaurar versão anterior?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação vai <strong>substituir todos os dados atuais de serviços/parcerias</strong> pelo estado salvo nesta importação. Os dados atuais serão perdidos.
              <br /><br />
              Se quiser preservar os dados atuais, importe a planilha mais recente depois de restaurar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-amber-600 hover:bg-amber-700"
              onClick={() => {
                if (confirmRestore !== null) {
                  setRestoring(true);
                  restaurarMutation.mutate({ historicoId: confirmRestore });
                }
              }}
            >
              {restoring ? "Restaurando..." : "Sim, restaurar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
