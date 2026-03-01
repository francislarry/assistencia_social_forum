import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";

export default function Gestores() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const { data, isLoading } = trpc.gestores.list.useQuery({ page, pageSize, search: search || undefined });
  const totalPages = Math.ceil((data?.total ?? 0) / pageSize);

  return (
    <div className="p-6 space-y-4 max-w-[1400px]">
      <div>
        <h1 className="text-2xl font-bold">Gestores de Parceria</h1>
        <p className="text-muted-foreground text-sm mt-0.5">
          {data?.total !== undefined ? `${data.total.toLocaleString("pt-BR")} registros` : "Carregando..."}
        </p>
      </div>

      <Card className="shadow-sm">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por organização, gestor ou SAS..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="text-xs">SAS</TableHead>
                <TableHead className="text-xs">Organização</TableHead>
                <TableHead className="text-xs">CNPJ</TableHead>
                <TableHead className="text-xs">Gestor da Parceria</TableHead>
                <TableHead className="text-xs">Suplente</TableHead>
                <TableHead className="text-xs">E-mail OSC</TableHead>
                <TableHead className="text-xs">Representante Legal</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                [...Array(10)].map((_, i) => (
                  <TableRow key={i}>
                    {[...Array(7)].map((_, j) => (
                      <TableCell key={j}><div className="h-4 bg-muted rounded animate-pulse" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : data?.data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                    Nenhum gestor encontrado.
                  </TableCell>
                </TableRow>
              ) : (
                data?.data.map((g) => (
                  <TableRow key={g.id} className="hover:bg-muted/30">
                    <TableCell className="text-xs">{g.sas || "—"}</TableCell>
                    <TableCell className="text-xs max-w-[200px]">
                      <span className="truncate block font-medium" title={g.organizacao ?? ""}>{g.organizacao || "—"}</span>
                      <span className="text-muted-foreground text-[10px]">{g.termoColaboracao}</span>
                    </TableCell>
                    <TableCell className="text-xs font-mono">{g.cnpj || "—"}</TableCell>
                    <TableCell className="text-xs">{g.gestorParceria || "—"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{g.suplente || "—"}</TableCell>
                    <TableCell className="text-xs">
                      {g.emailOsc ? (
                        <a href={`mailto:${g.emailOsc}`} className="text-primary hover:underline" onClick={(e) => e.stopPropagation()}>
                          {g.emailOsc}
                        </a>
                      ) : "—"}
                    </TableCell>
                    <TableCell className="text-xs">{g.representanteLegal || "—"}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        <div className="flex items-center justify-between px-4 py-3 border-t">
          <span className="text-xs text-muted-foreground">Página {page} de {totalPages || 1}</span>
          <div className="flex gap-1">
            <Button variant="outline" size="sm" className="h-7 w-7 p-0" onClick={() => setPage(p => p - 1)} disabled={page === 1}>
              <ChevronLeft className="w-3.5 h-3.5" />
            </Button>
            <Button variant="outline" size="sm" className="h-7 w-7 p-0" onClick={() => setPage(p => p + 1)} disabled={page >= totalPages}>
              <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
