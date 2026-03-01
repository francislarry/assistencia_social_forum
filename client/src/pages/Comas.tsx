import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, ChevronLeft, ChevronRight, AlertTriangle } from "lucide-react";

function getManutencaoStatus(statusManutencao: string | null | undefined, proximaManutencao: number | null | undefined) {
  if (statusManutencao === "IRREGULAR") {
    return { label: "Irregular", variant: "destructive" as const };
  }
  if (proximaManutencao && proximaManutencao <= new Date().getFullYear()) {
    return { label: `Manutenção ${proximaManutencao}`, variant: "secondary" as const };
  }
  return null;
}

export default function Comas() {
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [tipoInscricao, setTipoInscricao] = useState("all");
  const [statusManutencao, setStatusManutencao] = useState("all");
  const [sas, setSas] = useState("all");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 20;

  const { data: filterOptions } = trpc.comas.filterOptions.useQuery();

  const { data, isLoading } = trpc.comas.list.useQuery({
    search: search || undefined,
    tipoInscricao: tipoInscricao !== "all" ? tipoInscricao : undefined,
    statusManutencao: statusManutencao !== "all" ? statusManutencao : undefined,
    sas: sas !== "all" ? sas : undefined,
    page,
    pageSize: PAGE_SIZE,
  });

  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 1;

  function handleSearch() {
    setSearch(searchInput);
    setPage(1);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") handleSearch();
  }

  function resetFilters() {
    setSearch("");
    setSearchInput("");
    setTipoInscricao("all");
    setStatusManutencao("all");
    setSas("all");
    setPage(1);
  }

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Inscrições COMAS</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Organizações com inscrição ativa no Conselho Municipal de Assistência Social de São Paulo
            {data ? ` · ${data.total} registros encontrados` : ""}
          </p>
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="pt-4 pb-4">
          <div className="flex flex-wrap gap-3 items-end">
            <div className="flex gap-2 flex-1 min-w-[220px]">
              <Input
                placeholder="Buscar por nome, CNPJ, descrição ou inscrição..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={handleKeyDown}
                className="flex-1"
              />
              <Button onClick={handleSearch} size="icon" variant="default">
                <Search className="h-4 w-4" />
              </Button>
            </div>

            <Select value={tipoInscricao} onValueChange={(v) => { setTipoInscricao(v); setPage(1); }}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os tipos</SelectItem>
                {filterOptions?.tiposInscricao.map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={statusManutencao} onValueChange={(v) => { setStatusManutencao(v); setPage(1); }}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Manutenção" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toda manutenção</SelectItem>
                <SelectItem value="REGULAR">Regular</SelectItem>
                <SelectItem value="IRREGULAR">Irregular</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sas} onValueChange={(v) => { setSas(v); setPage(1); }}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="SAS" />
              </SelectTrigger>
              <SelectContent className="max-h-64">
                <SelectItem value="all">Todas as SAS</SelectItem>
                {filterOptions?.sasList.map((s) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {(search || tipoInscricao !== "all" || statusManutencao !== "all" || sas !== "all") && (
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
                  <TableHead className="w-[120px]">Inscrição</TableHead>
                  <TableHead className="min-w-[220px]">Nome</TableHead>
                  <TableHead className="min-w-[200px]">Descrição</TableHead>
                  <TableHead className="w-[100px]">Tipo</TableHead>
                  <TableHead className="w-[150px]">SAS</TableHead>
                  <TableHead className="w-[130px]">Manutenção</TableHead>
                  <TableHead className="w-[110px]">Próx. Manut.</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 10 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 7 }).map((_, j) => (
                        <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : data?.data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                      Nenhuma inscrição encontrada com os filtros selecionados.
                    </TableCell>
                  </TableRow>
                ) : (
                  data?.data.map((c) => {
                    const manutStatus = getManutencaoStatus(c.statusManutencao, c.proximaManutencao);
                    return (
                      <TableRow
                        key={c.id}
                        className="cursor-pointer hover:bg-muted/50 transition-colors"
                        onClick={() => setLocation(`/comas/${c.id}`)}
                      >
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {c.inscricao}
                        </TableCell>
                        <TableCell className="font-medium text-sm max-w-[220px]">
                          <span className="line-clamp-2">{c.nome || "—"}</span>
                        </TableCell>
                        <TableCell className="text-sm max-w-[200px]">
                          <span className="line-clamp-2 text-muted-foreground">{c.descricao || "—"}</span>
                        </TableCell>
                        <TableCell>
                          {c.tipoInscricao ? (
                            <Badge variant="outline" className="text-xs whitespace-nowrap">
                              {c.tipoInscricao}
                            </Badge>
                          ) : "—"}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {c.sas || "—"}
                        </TableCell>
                        <TableCell>
                          {manutStatus ? (
                            <Badge variant={manutStatus.variant} className="text-xs gap-1">
                              {manutStatus.variant === "destructive" && <AlertTriangle className="h-3 w-3" />}
                              {manutStatus.label}
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-xs text-green-700 border-green-300">
                              Regular
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {c.proximaManutencao || "—"}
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
