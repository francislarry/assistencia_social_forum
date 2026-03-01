import { trpc } from "@/lib/trpc";
import { useLocation, useParams } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { FonteOficialAviso } from "@/components/FonteOficialAviso";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft, Pencil, Building2, MapPin, Calendar, DollarSign,
  FileText, Users, Home, Phone, User, Lock,
} from "lucide-react";

function formatCurrency(v: number | null | undefined) {
  if (!v) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 2 }).format(v);
}

function formatDate(d: Date | string | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("pt-BR");
}

function getDaysUntil(date: Date | string | null | undefined): number | null {
  if (!date) return null;
  return Math.ceil((new Date(date).getTime() - Date.now()) / 86400000);
}

function VigenciaStatus({ terminoVigencia }: { terminoVigencia: Date | string | null | undefined }) {
  const days = getDaysUntil(terminoVigencia);
  if (days === null) return <Badge variant="secondary">Sem data</Badge>;
  if (days < 0) return <Badge variant="destructive">Vencido há {Math.abs(days)} dias</Badge>;
  if (days <= 30) return <Badge className="bg-red-100 text-red-700 border-red-200">Vence em {days} dias</Badge>;
  if (days <= 60) return <Badge className="bg-orange-100 text-orange-700 border-orange-200">Vence em {days} dias</Badge>;
  if (days <= 90) return <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">Vence em {days} dias</Badge>;
  return <Badge className="bg-green-100 text-green-700 border-green-200">Ativo — {days} dias restantes</Badge>;
}

function InfoRow({ label, value, secret }: { label: string; value?: string | number | null; secret?: boolean }) {
  return (
    <div className="grid grid-cols-[160px_1fr] gap-2 py-1.5">
      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</span>
      {secret ? (
        <span className="text-sm flex items-center gap-1.5 text-muted-foreground italic">
          <Lock className="w-3.5 h-3.5 text-amber-500" />
          <span className="text-amber-600 font-medium">Sigiloso</span>
          <span className="text-xs">(visível apenas para administradores)</span>
        </span>
      ) : (
        <span className="text-sm text-foreground">{value || "—"}</span>
      )}
    </div>
  );
}

export default function ServicoDetalhe() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const id = parseInt(params.id ?? "0");

  const { data: servico, isLoading } = trpc.servicos.get.useQuery({ id }, { enabled: !!id });
  const { data: gestor } = trpc.servicos.gestorByProcesso.useQuery(
    { processoAtual: servico?.processoAtual ?? "" },
    { enabled: !!servico?.processoAtual }
  );

  if (isLoading) {
    return (
      <div className="p-6 space-y-4 max-w-4xl">
        <div className="h-8 bg-muted rounded w-48 animate-pulse" />
        <div className="h-64 bg-muted rounded animate-pulse" />
      </div>
    );
  }

  if (!servico) {
    return (
      <div className="p-6 text-center">
        <p className="text-muted-foreground">Serviço não encontrado.</p>
        <Button variant="ghost" className="mt-4" onClick={() => setLocation("/servicos")}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Voltar
        </Button>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-5 max-w-4xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <Button variant="ghost" size="sm" className="mt-0.5 h-8 w-8 p-0" onClick={() => setLocation("/servicos")}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-xl font-bold text-foreground">
              {servico.nomeFantasia || servico.osc || "Serviço sem nome"}
            </h1>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <Badge variant="outline" className="text-xs">{servico.regiao || "—"}</Badge>
              <Badge variant="outline" className="text-xs">{servico.sas || "—"}</Badge>
              {servico.redeProtecao && (
                <Badge
                  className={`text-xs ${
                    servico.redeProtecao === "ESPECIAL - ALTA"
                      ? "bg-red-100 text-red-700"
                      : servico.redeProtecao === "ESPECIAL - MÉDIA"
                      ? "bg-orange-100 text-orange-700"
                      : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {servico.redeProtecao}
                </Badge>
              )}
              <VigenciaStatus terminoVigencia={servico.terminoVigencia} />
            </div>
          </div>
        </div>
        {user?.role === "admin" && (
          <Button size="sm" onClick={() => setLocation(`/servicos/${id}/editar`)} className="gap-1.5 shrink-0">
            <Pencil className="w-3.5 h-3.5" /> Editar
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-4">
          {/* Identificação */}
          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Building2 className="w-4 h-4 text-primary" /> Identificação da Parceria
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <InfoRow label="OSC" value={servico.osc} />
              <Separator />
              <InfoRow label="CNPJ" value={servico.cnpj} />
              <Separator />
              <InfoRow label="Nome Fantasia" value={servico.nomeFantasia} />
              <Separator />
              <InfoRow label="Tipologia" value={servico.tipologia} />
              <Separator />
              <InfoRow label="Modalidade" value={servico.modalidade} />
              <Separator />
              <InfoRow label="Tipo de Celebração" value={servico.tipoCelebracao} />
              <Separator />
              <InfoRow label="Termo de Colaboração" value={servico.termoColaboracao} />
              <Separator />
              <InfoRow label="Processo Atual" value={servico.processoAtual} />
              <Separator />
              <InfoRow label="Nº Edital" value={servico.numeroEdital} />
            </CardContent>
          </Card>

          {/* Localização */}
          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary" /> Localização
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <InfoRow
                label="Endereço"
                value={servico.enderecoServico}
                secret={!user || user.role !== "admin" ? (() => {
                  const t = servico.tipologia?.toUpperCase() ?? "";
                  return (
                    t.includes("SAICA") ||
                    t.includes("CASA DE PASSAGEM PARA MULHERES") ||
                    t.includes("CPMSV") ||
                    t.includes("CENTRO DE ACOLHIDA PARA MULHERES EM SITUA") ||
                    t.includes("SPSCAVV") ||
                    t.includes("SERVIÇO DE PROTEÇÃO SOCIAL ÀS CRIANÇAS E ADOLESCENTES VÍTIMAS")
                  );
                })() : false}
              />
              <Separator />
              <InfoRow label="Distrito" value={servico.distritoInstalacao} />
              <Separator />
              <InfoRow label="SAS" value={servico.sas} />
              <Separator />
              <InfoRow label="Região" value={servico.regiao} />
              <Separator />
              <InfoRow label="Tipo de Imóvel" value={servico.tipoImovel} />
            </CardContent>
          </Card>

          {/* Histórico */}
          {servico.historico && (
            <Card className="shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <FileText className="w-4 h-4 text-primary" /> Histórico
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-sm text-muted-foreground leading-relaxed">{servico.historico}</p>
              </CardContent>
            </Card>
          )}

          {/* Observação */}
          {servico.observacao && (
            <Card className="shadow-sm border-l-4 border-l-amber-400">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Observação</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-sm text-foreground">{servico.observacao}</p>
              </CardContent>
            </Card>
          )}

          {/* Gestor */}
          {gestor && (
            <Card className="shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <User className="w-4 h-4 text-primary" /> Gestor da Parceria
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <InfoRow label="Gestor" value={gestor.gestorParceria} />
                <Separator />
                <InfoRow label="Suplente" value={gestor.suplente} />
                <Separator />
                <InfoRow label="Representante Legal" value={gestor.representanteLegal} />
                <Separator />
                <InfoRow label="E-mail OSC" value={gestor.emailOsc} />
                <Separator />
                <InfoRow label="Endereço OSC" value={gestor.enderecoOsc} />
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Vigência */}
          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" /> Vigência
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-3">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Início</p>
                <p className="text-sm font-medium mt-0.5">{formatDate(servico.inicioVigencia)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Término</p>
                <p className="text-sm font-medium mt-0.5">{formatDate(servico.terminoVigencia)}</p>
              </div>
              {servico.tempoRestante && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">Tempo Restante</p>
                  <p className="text-sm font-medium mt-0.5">{servico.tempoRestante}</p>
                </div>
              )}
              <VigenciaStatus terminoVigencia={servico.terminoVigencia} />
            </CardContent>
          </Card>

          {/* Vagas */}
          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Users className="w-4 h-4 text-primary" /> Vagas
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs text-muted-foreground">Total Homologadas</span>
                <span className="text-lg font-bold text-foreground">
                  {servico.totalVagasHomologadas?.toLocaleString("pt-BR") || "—"}
                </span>
              </div>
              <Separator />
              <div className="flex justify-between items-center">
                <span className="text-xs text-muted-foreground">Vagas Dia</span>
                <span className="text-sm font-medium">{servico.vagasDia?.toLocaleString("pt-BR") || "—"}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-muted-foreground">Vagas Noite (Cama)</span>
                <span className="text-sm font-medium">{servico.vagasAcolhimentoNoite?.toLocaleString("pt-BR") || "—"}</span>
              </div>
            </CardContent>
          </Card>

          {/* Financeiro */}
          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-primary" /> Repasse Financeiro
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-2">
              <div className="flex justify-between">
                <span className="text-xs text-muted-foreground">Planilha Referencial</span>
                <span className="text-xs font-medium">{formatCurrency(servico.planilhaReferencial)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-muted-foreground">Aluguel (OSC)</span>
                <span className="text-xs font-medium">{formatCurrency(servico.aluguelOsc)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-muted-foreground">IPTU (OSC)</span>
                <span className="text-xs font-medium">{formatCurrency(servico.iptuOsc)}</span>
              </div>
              <Separator />
              <div className="flex justify-between">
                <span className="text-xs font-semibold">Total Repasse</span>
                <span className="text-sm font-bold text-primary">{formatCurrency(servico.totalRepasse)}</span>
              </div>
            </CardContent>
          </Card>

          {/* Dotação */}
          {servico.dotacao && (
            <Card className="shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Dotação Orçamentária</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-xs text-muted-foreground leading-relaxed">{servico.dotacao}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
      <FonteOficialAviso />
    </div>
  );
}
