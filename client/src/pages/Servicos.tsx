import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Search,
  Plus,
  Eye,
  Pencil,
  Trash2,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Download,
  Bookmark,
  X,
  Archive,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";

function formatCurrency(v: number | null | undefined) {
  if (!v) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);
}

function formatDate(d: Date | string | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("pt-BR");
}

function getDaysUntil(date: Date | string | null | undefined): number | null {
  if (!date) return null;
  return Math.ceil((new Date(date).getTime() - Date.now()) / 86400000);
}

function VigenciaBadge({ terminoVigencia }: { terminoVigencia: Date | string | null | undefined }) {
  const days = getDaysUntil(terminoVigencia);
  if (days === null) return <span className="text-muted-foreground text-xs">—</span>;
  if (days < 0) return <Badge variant="destructive" className="text-xs">Vencido</Badge>;
  if (days <= 30) return <Badge className="bg-red-100 text-red-700 border-red-200 text-xs">≤30d</Badge>;
  if (days <= 60) return <Badge className="bg-orange-100 text-orange-700 border-orange-200 text-xs">≤60d</Badge>;
  if (days <= 90) return <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200 text-xs">≤90d</Badge>;
  return <Badge className="bg-green-100 text-green-700 border-green-200 text-xs">Ativo</Badge>;
}

const PAGE_SIZES = [10, 20, 50, 100];

type TabType = "ativos" | "encerrados";

export default function Servicos() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const utils = trpc.useUtils();

  // Tab de visualização: ativos (padrão) ou encerrados
  const [activeTab, setActiveTab] = useState<TabType>("ativos");

  const [search, setSearch] = useState("");
  const [cnpjSearch, setCnpjSearch] = useState("");
  const [regiao, setRegiao] = useState("all");
  const [sas, setSas] = useState("all");
  const [redeProtecao, setRedeProtecao] = useState("all");
  const [tipologia, setTipologia] = useState("all");
  const [tipoCelebracao, setTipoCelebracao] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [sortBy, setSortBy] = useState("id");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [saveFilterName, setSaveFilterName] = useState("");
  const [showSaveFilter, setShowSaveFilter] = useState(false);

  const { data: filterOptions } = trpc.servicos.filterOptions.useQuery();

  // Filtro de status baseado na aba ativa
  const statusFilter = activeTab === "ativos" ? "ativo" : "vencido";

  const { data, isLoading } = trpc.servicos.list.useQuery({
    search: search || undefined,
    cnpj: cnpjSearch || undefined,
    regiao: regiao === "all" ? undefined : regiao,
    sas: sas === "all" ? undefined : sas,
    redeProtecao: redeProtecao === "all" ? undefined : redeProtecao,
    tipologia: tipologia === "all" ? undefined : tipologia,
    tipoCelebracao: tipoCelebracao === "all" ? undefined : tipoCelebracao,
    status: statusFilter,
    page,
    pageSize,
    sortBy,
    sortDir,
  });

  const { data: filtrosSalvos } = trpc.filtros.list.useQuery(undefined, { enabled: !!user });
  const createFiltro = trpc.filtros.create.useMutation({
    onSuccess: () => { utils.filtros.list.invalidate(); toast.success("Filtro salvo!"); setShowSaveFilter(false); setSaveFilterName(""); },
  });
  const deleteFiltro = trpc.filtros.delete.useMutation({
    onSuccess: () => { utils.filtros.list.invalidate(); toast.success("Filtro removido."); },
  });
  const deleteServico = trpc.servicos.delete.useMutation({
    onSuccess: () => { utils.servicos.list.invalidate(); toast.success("Serviço excluído."); setDeleteId(null); },
    onError: () => toast.error("Erro ao excluir serviço."),
  });

  const totalPages = Math.ceil((data?.total ?? 0) / pageSize);

  const handleSort = (col: string) => {
    if (sortBy === col) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortBy(col); setSortDir("asc"); }
    setPage(1);
  };

  const SortIcon = ({ col }: { col: string }) => (
    <span className="ml-1 text-muted-foreground">
      {sortBy === col ? (sortDir === "asc" ? "↑" : "↓") : "↕"}
    </span>
  );

  const applyFiltroSalvo = (filtros: any) => {
    setSearch(filtros.search || "");
    setCnpjSearch(filtros.cnpj || "");
    setRegiao(filtros.regiao || "all");
    setSas(filtros.sas || "all");
    setRedeProtecao(filtros.redeProtecao || "all");
    setTipologia(filtros.tipologia || "all");
    setTipoCelebracao(filtros.tipoCelebracao || "all");
    setPage(1);
  };

  const exportCSV = () => {
    if (!data?.data) return;
    const headers = ["ID", "Região", "SAS", "OSC", "Nome Fantasia", "Tipologia", "Vagas", "Repasse", "Início Vigência", "Término Vigência"];
    const rows = data.data.map((s) => [
      s.id, s.regiao, s.sas, s.osc, s.nomeFantasia, s.tipologia,
      s.totalVagasHomologadas, s.totalRepasse,
      formatDate(s.inicioVigencia), formatDate(s.terminoVigencia),
    ]);
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${v ?? ""}"`).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `parcerias-${activeTab}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const hasActiveFilters = regiao !== "all" || sas !== "all" || redeProtecao !== "all" || tipologia !== "all" || tipoCelebracao !== "all" || !!cnpjSearch;

  const clearFilters = () => {
    setSearch(""); setCnpjSearch(""); setRegiao("all"); setSas("all"); setRedeProtecao("all"); setTipologia("all"); setTipoCelebracao("all"); setPage(1);
  };

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    setPage(1);
    clearFilters();
  };

  return (
    <div className="p-6 space-y-4 max-w-[1400px]">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Serviços e Parcerias</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {data?.total !== undefined ? `${data.total.toLocaleString("pt-BR")} registros encontrados` : "Carregando..."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5">
            <Download className="w-3.5 h-3.5" /> Exportar CSV
          </Button>
          {user?.role === "admin" && (
            <Button size="sm" onClick={() => setLocation("/servicos/novo")} className="gap-1.5">
              <Plus className="w-3.5 h-3.5" /> Novo Serviço
            </Button>
          )}
        </div>
      </div>

      {/* Tabs: Ativos / Encerrados */}
      <div className="flex gap-1 border-b">
        <button
          onClick={() => handleTabChange("ativos")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === "ativos"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground"
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          Parcerias Ativas
          {activeTab === "ativos" && data?.total !== undefined && (
            <span className="ml-1 bg-primary/10 text-primary text-xs font-semibold px-1.5 py-0.5 rounded-full">
              {data.total.toLocaleString("pt-BR")}
            </span>
          )}
        </button>
        <button
          onClick={() => handleTabChange("encerrados")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === "encerrados"
              ? "border-muted-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground"
          }`}
        >
          <Archive className="w-4 h-4" />
          Histórico / Encerrados
          {activeTab === "encerrados" && data?.total !== undefined && (
            <span className="ml-1 bg-muted text-muted-foreground text-xs font-semibold px-1.5 py-0.5 rounded-full">
              {data.total.toLocaleString("pt-BR")}
            </span>
          )}
        </button>
      </div>

      {/* Aviso contextual para encerrados */}
      {activeTab === "encerrados" && (
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-sm text-amber-800">
          <Archive className="w-4 h-4 mt-0.5 shrink-0" />
          <span>
            <strong>Histórico de parcerias encerradas.</strong> Muitos destes registros correspondem a processos SEI anteriores de serviços que foram renovados e continuam ativos com novo número de processo.
          </span>
        </div>
      )}

      {/* Search + Filters */}
      <Card className="shadow-sm">
        <CardContent className="p-4 space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome, OSC, tipologia, processo..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setCnpjSearch(""); setPage(1); }}
                className="pl-9"
              />
            </div>
            <div className="relative w-56 shrink-0">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-muted-foreground pointer-events-none select-none">CNPJ</span>
              <Input
                placeholder="00.000.000/0000-00"
                value={cnpjSearch}
                onChange={(e) => { setCnpjSearch(e.target.value); setSearch(""); setPage(1); }}
                className="pl-12 font-mono text-sm"
              />
              {cnpjSearch && (
                <button
                  type="button"
                  onClick={() => { setCnpjSearch(""); setPage(1); }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1.5 shrink-0 text-muted-foreground">
                <X className="w-3.5 h-3.5" /> Limpar filtros
              </Button>
            )}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2 pt-1">
            <Select value={regiao} onValueChange={(v) => { setRegiao(v); setPage(1); }}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="Região" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as Regiões</SelectItem>
                {filterOptions?.regioes.filter(r => r && r !== "0").map((r) => (
                  <SelectItem key={r!} value={r!}>{r}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={sas} onValueChange={(v) => { setSas(v); setPage(1); }}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="SAS" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os SAS</SelectItem>
                {filterOptions?.sasList.map((s) => (
                  <SelectItem key={s!} value={s!}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={redeProtecao} onValueChange={(v) => { setRedeProtecao(v); setPage(1); }}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="Rede de Proteção" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as Redes</SelectItem>
                {filterOptions?.redeProtecao.map((r) => (
                  <SelectItem key={r!} value={r!}>{r}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={tipologia} onValueChange={(v) => { setTipologia(v); setPage(1); }}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="Tipologia" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as Tipologias</SelectItem>
                {filterOptions?.tipologias.map((t) => (
                  <SelectItem key={t!} value={t!}>
                    <span className="truncate">{t}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={tipoCelebracao} onValueChange={(v) => { setTipoCelebracao(v); setPage(1); }}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="Tipo Celebração" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os Tipos</SelectItem>
                {Array.from(new Set(filterOptions?.tipoCelebracao.map(t => t?.trim()).filter(Boolean))).map((t) => (
                  <SelectItem key={t!} value={t!}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Filtros Salvos */}
          {user?.role === "admin" && filtrosSalvos && filtrosSalvos.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1 border-t">
              <span className="text-xs text-muted-foreground self-center">Filtros salvos:</span>
              {filtrosSalvos.map((f) => (
                <div key={f.id} className="flex items-center gap-0.5">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-6 text-xs px-2"
                    onClick={() => applyFiltroSalvo(f.filtros)}
                  >
                    <Bookmark className="w-3 h-3 mr-1" />{f.nome}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                    onClick={() => deleteFiltro.mutate({ id: f.id })}
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {user?.role === "admin" && hasActiveFilters && (
            <div className="flex items-center gap-2 pt-1 border-t">
              {showSaveFilter ? (
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="Nome do filtro..."
                    value={saveFilterName}
                    onChange={(e) => setSaveFilterName(e.target.value)}
                    className="h-7 text-xs w-40"
                  />
                  <Button
                    size="sm"
                    className="h-7 text-xs"
                    disabled={!saveFilterName.trim()}
                    onClick={() => createFiltro.mutate({
                      nome: saveFilterName,
                      filtros: { search, regiao, sas, redeProtecao, tipologia, tipoCelebracao },
                    })}
                  >
                    Salvar
                  </Button>
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setShowSaveFilter(false)}>
                    Cancelar
                  </Button>
                </div>
              ) : (
                <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => setShowSaveFilter(true)}>
                  <Bookmark className="w-3 h-3" /> Salvar este filtro
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="shadow-sm">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="w-12 text-xs">ID</TableHead>
                <TableHead className="text-xs cursor-pointer hover:text-foreground" onClick={() => handleSort("regiao")}>
                  Região <SortIcon col="regiao" />
                </TableHead>
                <TableHead className="text-xs cursor-pointer hover:text-foreground" onClick={() => handleSort("sas")}>
                  SAS <SortIcon col="sas" />
                </TableHead>
                <TableHead className="text-xs cursor-pointer hover:text-foreground" onClick={() => handleSort("nomeFantasia")}>
                  Nome Fantasia <SortIcon col="nomeFantasia" />
                </TableHead>
                <TableHead className="text-xs cursor-pointer hover:text-foreground" onClick={() => handleSort("osc")}>
                  OSC <SortIcon col="osc" />
                </TableHead>
                <TableHead className="text-xs">Tipologia</TableHead>
                <TableHead className="text-xs text-right cursor-pointer hover:text-foreground" onClick={() => handleSort("totalVagasHomologadas")}>
                  Vagas <SortIcon col="totalVagasHomologadas" />
                </TableHead>
                <TableHead className="text-xs text-right cursor-pointer hover:text-foreground" onClick={() => handleSort("totalRepasse")}>
                  Repasse <SortIcon col="totalRepasse" />
                </TableHead>
                <TableHead className="text-xs cursor-pointer hover:text-foreground" onClick={() => handleSort("terminoVigencia")}>
                  Vigência <SortIcon col="terminoVigencia" />
                </TableHead>
                <TableHead className="text-xs">Status</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                [...Array(10)].map((_, i) => (
                  <TableRow key={i}>
                    {[...Array(11)].map((_, j) => (
                      <TableCell key={j}><div className="h-4 bg-muted rounded animate-pulse" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : data?.data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11} className="text-center py-12 text-muted-foreground">
                    {activeTab === "encerrados"
                      ? "Nenhuma parceria encerrada encontrada com os filtros aplicados."
                      : "Nenhum serviço ativo encontrado com os filtros aplicados."}
                  </TableCell>
                </TableRow>
              ) : (
                data?.data.map((s) => (
                  <TableRow
                    key={s.id}
                    className={`hover:bg-muted/30 cursor-pointer ${activeTab === "encerrados" ? "opacity-75" : ""}`}
                    onClick={() => setLocation(`/servicos/${s.id}`)}
                  >
                    <TableCell className="text-xs text-muted-foreground font-mono">{s.id}</TableCell>
                    <TableCell className="text-xs font-medium">{s.regiao || "—"}</TableCell>
                    <TableCell className="text-xs max-w-[120px] truncate" title={s.sas ?? ""}>{s.sas || "—"}</TableCell>
                    <TableCell className="text-xs max-w-[180px]">
                      <span className="font-medium truncate block" title={s.nomeFantasia ?? ""}>{s.nomeFantasia || "—"}</span>
                    </TableCell>
                    <TableCell className="text-xs max-w-[200px] truncate text-muted-foreground" title={s.osc ?? ""}>{s.osc || "—"}</TableCell>
                    <TableCell className="text-xs max-w-[160px]">
                      <span className="truncate block text-muted-foreground" title={s.tipologia ?? ""}>{s.tipologia || "—"}</span>
                    </TableCell>
                    <TableCell className="text-xs text-right font-medium">{s.totalVagasHomologadas?.toLocaleString("pt-BR") || "—"}</TableCell>
                    <TableCell className="text-xs text-right">{formatCurrency(s.totalRepasse)}</TableCell>
                    <TableCell className="text-xs whitespace-nowrap">{formatDate(s.terminoVigencia)}</TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <VigenciaBadge terminoVigencia={s.terminoVigencia} />
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                            <MoreHorizontal className="w-3.5 h-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setLocation(`/servicos/${s.id}`)}>
                            <Eye className="w-3.5 h-3.5 mr-2" /> Ver detalhes
                          </DropdownMenuItem>
                          {user?.role === "admin" && (
                            <>
                              <DropdownMenuItem onClick={() => setLocation(`/servicos/${s.id}/editar`)}>
                                <Pencil className="w-3.5 h-3.5 mr-2" /> Editar
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive"
                                onClick={() => setDeleteId(s.id)}
                              >
                                <Trash2 className="w-3.5 h-3.5 mr-2" /> Excluir
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-4 py-3 border-t">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Linhas por página:</span>
            <Select value={String(pageSize)} onValueChange={(v) => { setPageSize(Number(v)); setPage(1); }}>
              <SelectTrigger className="h-7 w-16 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZES.map((s) => <SelectItem key={s} value={String(s)}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-xs text-muted-foreground mr-2">
              Página {page} de {totalPages || 1}
            </span>
            <Button variant="outline" size="sm" className="h-7 w-7 p-0" onClick={() => setPage(1)} disabled={page === 1}>
              <ChevronsLeft className="w-3.5 h-3.5" />
            </Button>
            <Button variant="outline" size="sm" className="h-7 w-7 p-0" onClick={() => setPage((p) => p - 1)} disabled={page === 1}>
              <ChevronLeft className="w-3.5 h-3.5" />
            </Button>
            <Button variant="outline" size="sm" className="h-7 w-7 p-0" onClick={() => setPage((p) => p + 1)} disabled={page >= totalPages}>
              <ChevronRight className="w-3.5 h-3.5" />
            </Button>
            <Button variant="outline" size="sm" className="h-7 w-7 p-0" onClick={() => setPage(totalPages)} disabled={page >= totalPages}>
              <ChevronsRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Delete Dialog */}
      <AlertDialog open={deleteId !== null} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O serviço será permanentemente removido do sistema.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteId && deleteServico.mutate({ id: deleteId })}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
