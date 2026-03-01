import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { FonteOficialAviso } from "@/components/FonteOficialAviso";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, AlertTriangle, CheckCircle, Building2, MapPin, Mail, FileText, Calendar } from "lucide-react";

interface Props {
  id: number;
}

function InfoRow({ label, value }: { label: string; value?: string | number | null }) {
  if (!value) return null;
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</span>
      <span className="text-sm text-foreground">{String(value)}</span>
    </div>
  );
}

export default function ComasDetalhe({ id }: Props) {
  const [, setLocation] = useLocation();
  const { data: c, isLoading } = trpc.comas.get.useQuery({ id });

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
      </div>
    );
  }

  if (!c) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        <p>Inscrição não encontrada.</p>
        <Button variant="link" onClick={() => setLocation("/comas")}>Voltar à listagem</Button>
      </div>
    );
  }

  const isIrregular = c.statusManutencao === "IRREGULAR";
  const manutVencida = c.proximaManutencao && c.proximaManutencao <= new Date().getFullYear() && !isIrregular;

  return (
    <div className="p-6 space-y-5 max-w-5xl">
      {/* Cabeçalho */}
      <div className="flex items-start gap-4">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/comas")} className="mt-1 shrink-0">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="font-mono text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">{c.inscricao}</span>
            {c.tipoInscricao && <Badge variant="outline">{c.tipoInscricao}</Badge>}
            {isIrregular ? (
              <Badge variant="destructive" className="gap-1">
                <AlertTriangle className="h-3 w-3" /> Manutenção Irregular
              </Badge>
            ) : manutVencida ? (
              <Badge variant="secondary" className="gap-1">
                <AlertTriangle className="h-3 w-3" /> Manutenção {c.proximaManutencao}
              </Badge>
            ) : (
              <Badge variant="outline" className="text-green-700 border-green-300 gap-1">
                <CheckCircle className="h-3 w-3" /> Manutenção Regular
              </Badge>
            )}
          </div>
          <h1 className="text-xl font-bold text-foreground leading-tight">{c.nome || "Sem nome"}</h1>
          {c.descricao && <p className="text-sm text-muted-foreground mt-1">{c.descricao}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Dados da Organização */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" /> Dados da Organização
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <InfoRow label="CNPJ Sede" value={c.cnpj} />
            {c.cnpjFilial && (
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">CNPJ(s) Filial</span>
                <span className="text-sm text-foreground break-words">{c.cnpjFilial}</span>
              </div>
            )}
            <InfoRow label="SAS" value={c.sas} />
            {c.email && (
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                  <Mail className="h-3 w-3" /> E-mail
                </span>
                <span className="text-sm text-foreground break-all">{c.email}</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Endereços */}
        {(c.enderecoSede || c.enderecoFilial) && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" /> Endereços
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <InfoRow label="Endereço Sede" value={c.enderecoSede} />
              <InfoRow label="Endereço Filial" value={c.enderecoFilial} />
            </CardContent>
          </Card>
        )}

        {/* Inscrição e Manutenção */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" /> Inscrição e Manutenção
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <InfoRow label="Resolução de Inscrição" value={c.resolucaoInscricao} />
            {c.resolucaoAlteracao && (
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Resolução de Alteração</span>
                <span className="text-sm text-foreground">{c.resolucaoAlteracao}</span>
              </div>
            )}
            <div className="flex gap-4">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Status Manutenção</span>
                <Badge variant={isIrregular ? "destructive" : "outline"} className={!isIrregular ? "text-green-700 border-green-300" : ""}>
                  {c.statusManutencao || "—"}
                </Badge>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Próxima Manutenção</span>
                <span className="text-sm font-semibold">{c.proximaManutencao || "—"}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Histórico */}
        {(c.resolucaoManutencoes || c.historicoEntrega) && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" /> Histórico
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {c.resolucaoManutencoes && (
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Resoluções de Manutenção</span>
                  <span className="text-sm text-foreground whitespace-pre-line">{c.resolucaoManutencoes}</span>
                </div>
              )}
              <InfoRow label="Histórico de Entrega" value={c.historicoEntrega} />
            </CardContent>
          </Card>
        )}
      </div>
      <FonteOficialAviso />
    </div>
  );
}
