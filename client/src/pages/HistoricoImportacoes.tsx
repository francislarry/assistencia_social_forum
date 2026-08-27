import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { History, RotateCcw, TrendingUp, TrendingDown, Minus, AlertTriangle, FileSearch, PlusCircle, Edit2, Check, X } from "lucide-react";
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

type CampoAlterado = { campo: string; antes: string | null; depois: string | null };
type DiffItem = {
  id: number;
  processoAtual: string;
  nomeServico: string | null;
  osc: string | null;
  tipoAlteracao: string;
  camposAlterados: unknown;
};
function getCampos(d: DiffItem): CampoAlterado[] {
  if (!d.camposAlterados || !Array.isArray(d.camposAlterados)) return [];
  return d.camposAlterados as CampoAlterado[];
}

function DiffModal({ historicoId, onClose }: { historicoId: number; onClose: () => void }) {
  const [filtro, setFiltro] = useState<"todos" | "inserido" | "atualizado" | "removido">("todos");
  const [busca, setBusca] = useState("");
  const { data: diffs, isLoading } = trpc.servicos.diff.useQuery({ historicoId });

  const filtrados = (diffs ?? []).filter((d: DiffItem) => {
    if (filtro !== "todos" && d.tipoAlteracao !== filtro) return false;
    if (busca && !d.nomeServico?.toLowerCase().includes(busca.toLowerCase()) && !d.osc?.toLowerCase().includes(busca.toLowerCase()) && !d.processoAtual?.toLowerCase().includes(busca.toLowerCase())) return false;
    return true;
  });

  const inseridos = (diffs ?? []).filter((d: DiffItem) => d.tipoAlteracao === "inserido").length;
  const atualizados = (diffs ?? []).filter((d: DiffItem) => d.tipoAlteracao === "atualizado").length;
  const removidos = (diffs ?? []).filter((d: DiffItem) => d.tipoAlteracao === "removido").length;

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSearch className="w-5 h-5 text-primary" />
            Relatório de Alterações
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex-1 flex items-center justify-center py-12">
            <p className="text-muted-foreground">Carregando alterações...</p>
          </div>
        ) : !diffs || diffs.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-12 gap-3">
            <FileSearch className="w-10 h-10 text-muted-foreground" />
            <p className="text-muted-foreground text-center">Nenhuma alteração registrada para esta importação.</p>
            <p className="text-xs text-muted-foreground text-center">O relatório detalhado só é gerado a partir das importações realizadas após esta funcionalidade ser ativada.</p>
          </div>
        ) : (
          <>
            {/* Resumo */}
            <div className="flex gap-3 flex-wrap">
              <button onClick={() => setFiltro("todos")} className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${filtro === "todos" ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted"}`}>
                Todos ({diffs.length})
              </button>
              <button onClick={() => setFiltro("inserido")} className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${filtro === "inserido" ? "bg-emerald-600 text-white border-emerald-600" : "border-emerald-300 text-emerald-700 hover:bg-emerald-50"}`}>
                + Inseridos ({inseridos})
              </button>
              <button onClick={() => setFiltro("atualizado")} className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${filtro === "atualizado" ? "bg-blue-600 text-white border-blue-600" : "border-blue-300 text-blue-700 hover:bg-blue-50"}`}>
                ~ Atualizados ({atualizados})
              </button>
              {removidos > 0 && (
                <button onClick={() => setFiltro("removido")} className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${filtro === "removido" ? "bg-red-600 text-white border-red-600" : "border-red-300 text-red-700 hover:bg-red-50"}`}>
                  - Removidos ({removidos})
                </button>
              )}
            </div>

            <Input
              placeholder="Buscar por serviço, OSC ou processo..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="text-sm"
            />

            {/* Lista de diffs */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {filtrados.length === 0 ? (
                <p className="text-muted-foreground text-sm text-center py-8">Nenhum resultado para o filtro selecionado.</p>
              ) : (
                filtrados.map((d: DiffItem) => (
                  <div key={d.id} className={`rounded-lg border p-3 text-sm ${d.tipoAlteracao === "inserido" ? "border-emerald-200 bg-emerald-50/50" : d.tipoAlteracao === "removido" ? "border-red-200 bg-red-50/50" : "border-blue-200 bg-blue-50/50"}`}>
                    <div className="flex items-start gap-2 mb-2">
                      <Badge variant="outline" className={`text-xs shrink-0 ${d.tipoAlteracao === "inserido" ? "border-emerald-400 text-emerald-700" : d.tipoAlteracao === "removido" ? "border-red-400 text-red-700" : "border-blue-400 text-blue-700"}`}>
                        {d.tipoAlteracao === "inserido" ? "+ Novo" : d.tipoAlteracao === "removido" ? "- Removido" : "~ Atualizado"}
                      </Badge>
                      <div className="min-w-0">
                        <p className="font-medium text-foreground truncate">{d.nomeServico ?? "(sem nome)"}</p>
                        <p className="text-xs text-muted-foreground">{d.osc ?? ""} · {d.processoAtual}</p>
                      </div>
                    </div>
                    {d.tipoAlteracao === "atualizado" && getCampos(d).length > 0 && (
                      <div className="mt-2 space-y-1 border-t border-blue-200 pt-2">
                        {getCampos(d).map((c, i) => (
                          <div key={i} className="grid grid-cols-[120px_1fr_1fr] gap-2 text-xs">
                            <span className="font-medium text-muted-foreground">{c.campo}</span>
                            <span className="text-red-600 line-through truncate">{c.antes ?? "(vazio)"}</span>
                            <span className="text-emerald-700 font-medium truncate">{c.depois ?? "(vazio)"}</span>
                          </div>
                         ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function SigilososSemSas() {
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.servicos.sigilososSemSas.useQuery();
  const atualizarMutation = trpc.servicos.atualizarSasServico.useMutation({
    onSuccess: () => {
      toast.success("SAS atualizada com sucesso.");
      utils.servicos.sigilososSemSas.invalidate();
      setEditando(null);
    },
    onError: (err) => toast.error(`Erro: ${err.message}`),
  });

  const [editando, setEditando] = useState<number | null>(null);
  const [novoSas, setNovoSas] = useState("");
  const [busca, setBusca] = useState("");

  const sigilosos = (data?.data ?? []).filter((s: any) => s.sas === "SIGILOSO");
  const termoBusca = busca.trim().toLocaleLowerCase("pt-BR");
  const sigilososFiltrados = termoBusca
    ? sigilosos.filter((s: any) => [s.nomeFantasia, s.osc, s.processoAtual, s.sas]
      .some((valor) => String(valor ?? "").toLocaleLowerCase("pt-BR").includes(termoBusca)))
    : sigilosos;

  if (isLoading) return <div className="py-8 text-center text-muted-foreground text-sm">Carregando...</div>;

  if (sigilosos.length === 0) {
    return (
      <div className="py-8 flex flex-col items-center gap-3 text-center">
        <Check className="w-10 h-10 text-emerald-500" />
        <p className="text-muted-foreground text-sm">Todos os serviços sigilosos já têm SAS identificada.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {sigilosos.length} serviço(s) sigiloso(s) sem SAS identificada. Preencha a SAS manualmente para que sejam contabilizados corretamente no gráfico por região.
      </p>
      <Input
        value={busca}
        onChange={(event) => setBusca(event.target.value)}
        placeholder="Buscar por serviço, OSC, processo ou SAS"
        aria-label="Buscar serviços sigilosos sem SAS"
      />
      {termoBusca && (
        <p className="text-xs text-muted-foreground">
          {sigilososFiltrados.length} resultado(s) encontrado(s).
        </p>
      )}
      <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
        {sigilososFiltrados.map((s: any) => (
          <div key={s.id} className="flex items-center gap-3 rounded-lg border p-3 text-sm">
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{s.nomeFantasia ?? s.osc ?? "(sem nome)"}</p>
              <p className="text-xs text-muted-foreground">{s.osc} · {s.processoAtual}</p>
            </div>
            {editando === s.id ? (
              <div className="flex items-center gap-2 shrink-0">
                <Input
                  value={novoSas}
                  onChange={(e) => setNovoSas(e.target.value)}
                  placeholder="Ex: SAS MOOCA"
                  className="w-40 h-8 text-xs"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && novoSas.trim()) {
                      atualizarMutation.mutate({ id: s.id, sas: novoSas.trim() });
                    }
                  }}
                />
                <Button
                  size="sm"
                  className="h-8 px-2"
                  disabled={!novoSas.trim() || atualizarMutation.isPending}
                  onClick={() => atualizarMutation.mutate({ id: s.id, sas: novoSas.trim() })}
                >
                  <Check className="w-3.5 h-3.5" />
                </Button>
                <Button size="sm" variant="ghost" className="h-8 px-2" onClick={() => setEditando(null)}>
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>
            ) : (
              <Button
                size="sm"
                variant="outline"
                className="shrink-0 gap-1.5 text-xs h-8"
                onClick={() => { setEditando(s.id); setNovoSas(""); }}
              >
                <Edit2 className="w-3 h-3" />
                Informar SAS
              </Button>
            )}
          </div>
        ))}
        {sigilososFiltrados.length === 0 && (
          <p className="py-6 text-center text-sm text-muted-foreground">Nenhum serviço corresponde à busca.</p>
        )}
      </div>
    </div>
  );
}

export default function HistoricoImportacoes() {
  const { user } = useAuth();
  const [confirmRestore, setConfirmRestore] = useState<number | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [diffHistoricoId, setDiffHistoricoId] = useState<number | null>(null);
  const [abaSigilosos, setAbaSigilosos] = useState(false);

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

      {/* Abas */}
      <div className="flex gap-2 border-b">
        <button
          onClick={() => setAbaSigilosos(false)}
          className={`pb-2 px-1 text-sm font-medium border-b-2 transition-colors ${!abaSigilosos ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
        >
          Importações
        </button>
        <button
          onClick={() => setAbaSigilosos(true)}
          className={`pb-2 px-1 text-sm font-medium border-b-2 transition-colors flex items-center gap-1.5 ${abaSigilosos ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
        >
          <PlusCircle className="w-3.5 h-3.5" />
          Sigilosos sem SAS
        </button>
      </div>

      {abaSigilosos ? (
        <SigilososSemSas />
      ) : isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-muted rounded w-1/3 mb-3" />
                <div className="h-3 bg-muted rounded w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : !historico || historico.length === 0 ? (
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
                    <div className="flex gap-2 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5 text-xs"
                        onClick={() => setDiffHistoricoId(item.id)}
                      >
                        <FileSearch className="w-3.5 h-3.5" />
                        Ver alterações
                      </Button>
                      {!isFirst && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1.5 text-amber-700 border-amber-300 hover:bg-amber-50 text-xs"
                          onClick={() => setConfirmRestore(item.id)}
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Restaurar
                        </Button>
                      )}
                    </div>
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

                  {Math.abs(repasseDiff) > 5000000 && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 p-3">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <p className="text-xs text-amber-800">
                        <strong>Variação significativa no repasse:</strong> {repasseDiff > 0 ? "aumento" : "redução"} de {formatCurrency(Math.abs(repasseDiff))} em relação ao estado anterior.
                      </p>
                    </div>
                  )}
                  {Math.abs(servicosDiff) > 50 && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg bg-blue-50 border border-blue-200 p-3">
                      <AlertTriangle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <p className="text-xs text-blue-800">
                        <strong>Variação significativa nos registros:</strong> {servicosDiff > 0 ? "adicionados" : "removidos"} {formatNumber(Math.abs(servicosDiff))} serviços.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal de diff */}
      {diffHistoricoId !== null && (
        <DiffModal historicoId={diffHistoricoId} onClose={() => setDiffHistoricoId(null)} />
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
