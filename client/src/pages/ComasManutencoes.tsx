import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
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
import { AlertTriangle, CheckCircle, Clock, Search, ExternalLink, CalendarClock } from "lucide-react";

const PRAZO_2026 = "30/06/2026";
const RESOLUCAO_REF = "Resolução COMAS-SP nº 2547/2025";

export default function ComasManutencoes() {
  const [, setLocation] = useLocation();
  const currentYear = new Date().getFullYear();
  const [ano, setAno] = useState(currentYear);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 30;

  const { data, isLoading } = trpc.comas.list.useQuery({
    proximaManutencao: ano,
    search: search || undefined,
    statusManutencao: statusFilter !== "todos" ? statusFilter : undefined,
    page,
    pageSize: PAGE_SIZE,
  });

  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 1;

  const statusBadge = (status: string | null) => {
    if (!status) return <Badge variant="outline">—</Badge>;
    if (status === "REGULAR")
      return <Badge className="bg-green-100 text-green-800 border-green-200">Regular</Badge>;
    if (status === "IRREGULAR")
      return <Badge variant="destructive">Irregular</Badge>;
    return <Badge variant="secondary">{status}</Badge>;
  };

  return (
    <div className="p-6 space-y-5">
      {/* Cabeçalho */}
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <CalendarClock className="h-6 w-6 text-primary" />
          Manutenções do Ano
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Organizações com manutenção de inscrição prevista para o ano selecionado
        </p>
      </div>

      {/* Alerta de prazo para o ano corrente */}
      {ano === currentYear && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-amber-800">
                  Prazo de entrega: {PRAZO_2026}
                </p>
                <p className="text-xs text-amber-700 mt-0.5">
                  Conforme {RESOLUCAO_REF}, as organizações listadas abaixo devem protocolar o pedido de manutenção
                  exclusivamente via Portal 156 até {PRAZO_2026}. A não entrega acarreta cancelamento da inscrição
                  (Art. 41 da Resolução COMAS-SP nº 2118/2023).
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filtros */}
      <Card>
        <CardContent className="pt-4 pb-4">
          <div className="flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome ou inscrição..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="pl-9"
              />
            </div>

            <Select value={String(ano)} onValueChange={(v) => { setAno(Number(v)); setPage(1); }}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[2024, 2025, 2026, 2027, 2028].map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Status manutenção" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os status</SelectItem>
                <SelectItem value="REGULAR">Regular</SelectItem>
                <SelectItem value="IRREGULAR">Irregular</SelectItem>
              </SelectContent>
            </Select>

            {data && (
              <span className="text-sm text-muted-foreground ml-auto">
                {data.total} organização{data.total !== 1 ? "s" : ""}
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Resumo rápido */}
      {data && !isLoading && (
        <div className="grid grid-cols-3 gap-3">
          <Card>
            <CardContent className="pt-4 pb-4 flex items-center gap-3">
              <Clock className="h-5 w-5 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Total em {ano}</p>
                <p className="text-xl font-bold">{data.total}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tabela */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">
            Organizações com manutenção prevista para {ano}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : !data || data.data.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <CheckCircle className="h-8 w-8 mx-auto mb-2 text-green-500" />
              <p>Nenhuma organização encontrada com manutenção prevista para {ano}.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-36">Inscrição</TableHead>
                    <TableHead>Nome</TableHead>
                    <TableHead className="w-24">Tipo</TableHead>
                    <TableHead className="w-32">SAS</TableHead>
                    <TableHead className="w-36">Status Manutenção</TableHead>
                    <TableHead className="w-10"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.data.map((r) => (
                    <TableRow
                      key={r.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => setLocation(`/comas/${r.id}`)}
                    >
                      <TableCell className="font-mono text-xs">{r.inscricao}</TableCell>
                      <TableCell className="font-medium">{r.nome}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {r.tipoInscricao}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{r.sas}</TableCell>
                      <TableCell>{statusBadge(r.statusManutencao)}</TableCell>
                      <TableCell>
                        <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Paginação */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Anterior
          </Button>
          <span className="text-sm text-muted-foreground">
            Página {page} de {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page === totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Próxima
          </Button>
        </div>
      )}
    </div>
  );
}
