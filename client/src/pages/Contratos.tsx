import { useState, useMemo } from "react";
import { useLocation, useSearch } from "wouter";
import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, ChevronLeft, ChevronRight, FileText } from "lucide-react";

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

function getVigenciaStatus(termino: Date | string | null | undefined) {
  if (!termino) return { label: "Sem data", color: "bg-muted-foreground/40", text: "text-muted-foreground", badge: null };
  const d = new Date(termino);
  const hoje = new Date();
  const diff = Math.ceil((d.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
  if (diff < 0) return { label: "Vencido", color: "bg-destructive", text: "text-destructive", badge: { label: "Vencido", variant: "destructive" as const } };
  if (diff <= 30) return { label: `Vence em ${diff}d`, color: "bg-destructive", text: "text-destructive", badge: { label: `${diff}d`, variant: "destructive" as const } };
  if (diff <= 90) return { label: `Vence em ${diff}d`, color: "bg-amber-500", text: "text-amber-700 dark:text-amber-400", badge: { label: `${diff}d`, variant: "secondary" as const } };
  return { label: "Vigente", color: "bg-emerald-500", text: "text-muted-foreground", badge: null };
}

export default function Contratos() {
  const [, setLocation] = useLocation();
  const searchStr = useSearch();
  const urlParams = new URLSearchParams(searchStr);
  const urlVigencia = urlParams.get("vigencia") as "vigentes" | "vencidos" | "todos" | null;

  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [cnpjInput, setCnpjInput] = useState("");
  const [cnpjSearch, setCnpjSearch] = useState("");
  const [tipoObjeto, setTipoObjeto] = useState("all");
  const [contratoOuAta, setContratoOuAta] = useState("all");
  const [ano, setAno] = useState("all");
  const [vigencia, setVigencia] = useState<"vigentes" | "vencidos" | "todos">(
    urlVigencia && ["vigentes", "vencidos", "todos"].includes(urlVigencia) ? urlVigencia : "vigentes"
  );
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 20;

  const { data: filterOptions } = trpc.contratos.filterOptions.useQuery();

  const { data, isLoading } = trpc.contratos.list.useQuery({
    search: (search || cnpjSearch) || undefined,
    tipoObjeto: tipoObjeto !== "all" ? tipoObjeto : undefined,
    contratoOuAta: contratoOuAta !== "all" ? contratoOuAta : undefined,
    ano: ano !== "all" ? parseInt(ano) : undefined,
    vigencia,
    page,
    pageSize: PAGE_SIZE,
    sortBy: "terminoVigencia",
    sortDir: vigencia === "vencidos" ? "desc" : "asc",
  });

  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 1;

  function handleSearch() {
    setSearch(searchInput);
    setCnpjSearch("");
    // Ao buscar por texto, mostrar todos (vigentes e vencidos)
    if (searchInput) setVigencia("todos");
    setPage(1);
  }

  function handleCnpjSearch() {
    setCnpjSearch(cnpjInput);
    setSearch("");
    setSearchInput("");
    // Ao buscar por CNPJ, mostrar todos (vigentes e vencidos)
    if (cnpjInput) setVigencia("todos");
    setPage(1);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") handleSearch();
  }

  function resetFilters() {
    setSearch("");
    setSearchInput("");
    setCnpjInput("");
    setCnpjSearch("");
    setTipoObjeto("all");
    setContratoOuAta("all");
    setAno("all");
    setVigencia("vigentes");
    setPage(1);
  }

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Contratos Administrativos</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {data ? `${data.total} contratos encontrados` : "Carregando..."}
          </p>
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="pt-4 pb-4">
          <div className="flex flex-wrap gap-3 items-end">
            <div className="flex gap-2 flex-1 min-w-[280px]">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por empresa, objeto ou processo SEI..."
                  value={searchInput}
                  onChange={(e) => { setSearchInput(e.target.value); if (!e.target.value) { setSearch(""); setPage(1); } }}
                  onKeyDown={handleKeyDown}
                  className="pl-9"
                />
              </div>
              <Button onClick={handleSearch} size="sm" variant="default">
                Buscar
              </Button>
            </div>
            <div className="relative w-52 shrink-0">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-muted-foreground pointer-events-none select-none">CNPJ</span>
              <Input
                placeholder="00.000.000/0000-00"
                value={cnpjInput}
                onChange={(e) => { setCnpjInput(e.target.value); if (!e.target.value) { setCnpjSearch(""); setPage(1); } }}
                onKeyDown={(e) => e.key === "Enter" && handleCnpjSearch()}
                className="pl-12 font-mono text-sm"
              />
              {cnpjInput && (
                <button type="button" onClick={() => { setCnpjInput(""); setCnpjSearch(""); setPage(1); }} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  <span className="text-xs">✕</span>
                </button>
              )}
            </div>

            <Select value={tipoObjeto} onValueChange={(v) => { setTipoObjeto(v); setPage(1); }}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Tipo de Objeto" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os tipos</SelectItem>
                {filterOptions?.tiposObjeto.map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={contratoOuAta} onValueChange={(v) => { setContratoOuAta(v); setPage(1); }}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Contrato/ATA" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Contrato ou ATA</SelectItem>
                <SelectItem value="CONTRATO">Contrato</SelectItem>
                <SelectItem value="ATA">ATA</SelectItem>
              </SelectContent>
            </Select>

            <Select value={ano} onValueChange={(v) => { setAno(v); setPage(1); }}>
              <SelectTrigger className="w-[120px]">
                <SelectValue placeholder="Ano" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os anos</SelectItem>
                {filterOptions?.anos.map((a) => (
                  <SelectItem key={a} value={String(a)}>{a}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Filtro de vigência */}
            <div className="flex gap-1 rounded-lg border p-1 bg-muted/30">
              {(["vigentes", "todos", "vencidos"] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => { setVigencia(v); setPage(1); }}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                    vigencia === v
                      ? v === "vencidos"
                        ? "bg-destructive text-destructive-foreground shadow-sm"
                        : v === "vigentes"
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {v === "vigentes" ? "Vigentes" : v === "vencidos" ? "Vencidos" : "Todos"}
                </button>
              ))}
            </div>

            {(search || tipoObjeto !== "all" || contratoOuAta !== "all" || ano !== "all" || vigencia !== "vigentes") && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                Limpar filtros
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Tabela */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="w-[140px]">Processo SEI</TableHead>
                  <TableHead className="min-w-[200px]">Empresa</TableHead>
                  <TableHead className="min-w-[200px]">Objeto</TableHead>
                  <TableHead className="w-[120px]">Tipo</TableHead>
                  <TableHead className="w-[80px]">Ano</TableHead>
                  <TableHead className="w-[110px]">Início</TableHead>
                  <TableHead className="w-[110px]">Término</TableHead>
                  <TableHead className="w-[130px] text-right">Valor</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 10 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 8 }).map((_, j) => (
                        <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : data?.data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                      Nenhum contrato encontrado com os filtros selecionados.
                    </TableCell>
                  </TableRow>
                ) : (
                  data?.data.map((c) => {
                    const status = getVigenciaStatus(c.terminoVigencia);
                    return (
                      <TableRow
                        key={c.id}
                        className="cursor-pointer hover:bg-muted/50 transition-colors"
                        onClick={() => setLocation(`/contratos/${c.id}`)}
                      >
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {c.processoSei || "—"}
                        </TableCell>
                        <TableCell className="font-medium text-sm max-w-[200px]">
                          <span className="line-clamp-2">{c.empresa || "—"}</span>
                        </TableCell>
                        <TableCell className="text-sm max-w-[200px]">
                          <span className="line-clamp-2">{c.objetoEspecifico || c.objetoDetalhado || "—"}</span>
                        </TableCell>
                        <TableCell>
                          {c.tipoObjeto ? (
                            <Badge variant="outline" className="text-xs whitespace-nowrap">
                              {c.tipoObjeto}
                            </Badge>
                          ) : "—"}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{c.ano || "—"}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{formatDate(c.inicioContrato)}</TableCell>
                        <TableCell className="text-sm">
                          <div className="flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${status?.color ?? "bg-muted-foreground/40"}`} title={status?.label} />
                            <span className={`text-sm ${status?.text ?? "text-muted-foreground"}`}>
                              {formatDate(c.terminoVigencia)}
                            </span>
                            {status?.badge && (
                              <Badge variant={status.badge.variant} className="text-xs px-1 py-0">
                                {status.badge.label}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-medium text-sm">
                          {formatCurrency(c.valor)}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* Paginação */}
          {data && data.total > PAGE_SIZE && (
            <div className="flex items-center justify-between px-4 py-3 border-t">
              <span className="text-sm text-muted-foreground">
                Página {page} de {totalPages} ({data.total} registros)
              </span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
