import { useLocation, useParams } from "wouter";
import { trpc } from "@/lib/trpc";
import { FonteOficialAviso } from "@/components/FonteOficialAviso";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Building2, Calendar, FileText, Hash, Tag, Banknote, ClipboardList } from "lucide-react";

function formatCurrency(value: number | null | undefined) {
  if (value == null) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function formatDate(val: Date | string | null | undefined) {
  if (!val) return "—";
  const d = new Date(val);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR");
}

function getVigenciaStatus(termino: Date | string | null | undefined) {
  if (!termino) return null;
  const d = new Date(termino);
  const hoje = new Date();
  const diff = Math.ceil((d.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
  if (diff < 0) return { label: `Vencido há ${Math.abs(diff)} dias`, variant: "destructive" as const };
  if (diff === 0) return { label: "Vence hoje", variant: "destructive" as const };
  if (diff <= 30) return { label: `Vence em ${diff} dias`, variant: "destructive" as const };
  if (diff <= 90) return { label: `Vence em ${diff} dias`, variant: "secondary" as const };
  return { label: `${diff} dias restantes`, variant: "outline" as const };
}

function InfoRow({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5 py-2 border-b last:border-0">
      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</span>
      <span className={`text-sm text-foreground ${mono ? "font-mono" : ""}`}>{value || "—"}</span>
    </div>
  );
}

export default function ContratoDetalhe() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const id = parseInt(params.id ?? "0");

  const { data: contrato, isLoading, error } = trpc.contratos.get.useQuery({ id }, { enabled: !!id });

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !contrato) {
    return (
      <div className="p-6">
        <Button variant="ghost" onClick={() => setLocation("/contratos")} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" /> Voltar
        </Button>
        <p className="text-muted-foreground">Contrato não encontrado.</p>
      </div>
    );
  }

  const vigenciaStatus = getVigenciaStatus(contrato.terminoVigencia);

  return (
    <div className="p-6 space-y-5 max-w-4xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => setLocation("/contratos")}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Contratos
        </Button>
      </div>

      {/* Cabeçalho */}
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <h1 className="text-xl font-bold text-foreground leading-tight">
            {contrato.empresa || "Empresa não informada"}
          </h1>
          <div className="flex gap-2 flex-wrap">
            {contrato.contratoOuAta && (
              <Badge variant="outline">{contrato.contratoOuAta}</Badge>
            )}
            {contrato.ano && (
              <Badge variant="secondary">{contrato.ano}</Badge>
            )}
            {vigenciaStatus && (
              <Badge variant={vigenciaStatus.variant}>{vigenciaStatus.label}</Badge>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-1">
          {contrato.cnpjEmpresa && (
            <p className="text-sm font-mono text-muted-foreground">
              CNPJ: <span className="font-semibold text-foreground">{contrato.cnpjEmpresa}</span>
            </p>
          )}
          {contrato.processoSei && (
            <p className="text-sm font-mono text-muted-foreground">Processo SEI: {contrato.processoSei}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Objeto */}
        <Card className="md:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-primary" />
              Objeto do Contrato
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {contrato.objetoEspecifico && (
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium mb-1">Resumo</p>
                <p className="text-sm font-medium">{contrato.objetoEspecifico}</p>
              </div>
            )}
            {contrato.objetoDetalhado && contrato.objetoDetalhado !== contrato.objetoEspecifico && (
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium mb-1">Descrição completa</p>
                <p className="text-sm text-muted-foreground leading-relaxed">{contrato.objetoDetalhado}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Informações do Contrato */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              Informações do Instrumento
            </CardTitle>
          </CardHeader>
          <CardContent>
            <InfoRow label="Instrumento" value={contrato.instrumento} />
            <InfoRow label="Modalidade" value={contrato.modalidade} />
            <InfoRow label="Tipo de Objeto" value={
              contrato.tipoObjeto ? (
                <Badge variant="outline" className="text-xs">{contrato.tipoObjeto}</Badge>
              ) : null
            } />
            <InfoRow label="Tipo" value={contrato.contratoOuAta} />
          </CardContent>
        </Card>

        {/* Vigência e Valor */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" />
              Vigência e Valor
            </CardTitle>
          </CardHeader>
          <CardContent>
            <InfoRow label="Início da Vigência" value={formatDate(contrato.inicioContrato)} />
            <InfoRow label="Término da Vigência" value={
              <span className={vigenciaStatus?.variant === "destructive" ? "text-destructive font-medium" : ""}>
                {formatDate(contrato.terminoVigencia)}
              </span>
            } />
            <InfoRow label="Valor do Contrato" value={
              <span className="text-lg font-bold text-primary">{formatCurrency(contrato.valor)}</span>
            } />
            {contrato.dotacao && (
              <InfoRow label="Dotação Orçamentária" value={contrato.dotacao} mono />
            )}
          </CardContent>
        </Card>
      </div>
      <FonteOficialAviso />
    </div>
  );
}
