import { trpc } from "@/lib/trpc";
import { useLocation, useParams } from "wouter";
import { useForm } from "react-hook-form";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Lock, Save } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";

type FormData = {
  regiao: string; redeProtecao: string; sas: string; historico: string;
  numeroEdital: string; termoColaboracao: string; tipoCelebracao: string;
  processoAtual: string; osc: string; cnpj: string; tipologia: string;
  modalidade: string; totalVagasHomologadas: string; vagasDia: string;
  vagasAcolhimentoNoite: string; nomeFantasia: string; tipoImovel: string;
  enderecoServico: string; distritoInstalacao: string;
  inicioVigencia: string; terminoVigencia: string; tempoRestante: string;
  observacao: string; planilhaReferencial: string; aluguelOsc: string;
  iptuOsc: string; totalRepasse: string; dotacao: string;
};

function safeDate(d: Date | string | null | undefined): string {
  if (!d) return "";
  try { return new Date(d).toISOString().split("T")[0]; } catch { return ""; }
}

export default function ServicoForm() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const id = params.id && params.id !== "novo" ? parseInt(params.id) : null;
  const isEdit = !!id;
  const utils = trpc.useUtils();
  const { user } = useAuth();

  const { data: servico, isLoading } = trpc.servicos.get.useQuery(
    { id: id! },
    { enabled: !!id }
  );

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormData>();

  useEffect(() => {
    if (servico) {
      reset({
        regiao: servico.regiao ?? "",
        redeProtecao: servico.redeProtecao ?? "",
        sas: servico.sas ?? "",
        historico: servico.historico ?? "",
        numeroEdital: servico.numeroEdital ?? "",
        termoColaboracao: servico.termoColaboracao ?? "",
        tipoCelebracao: servico.tipoCelebracao ?? "",
        processoAtual: servico.processoAtual ?? "",
        osc: servico.osc ?? "",
        cnpj: servico.cnpj ?? "",
        tipologia: servico.tipologia ?? "",
        modalidade: servico.modalidade ?? "",
        totalVagasHomologadas: servico.totalVagasHomologadas?.toString() ?? "",
        vagasDia: servico.vagasDia?.toString() ?? "",
        vagasAcolhimentoNoite: servico.vagasAcolhimentoNoite?.toString() ?? "",
        nomeFantasia: servico.nomeFantasia ?? "",
        tipoImovel: servico.tipoImovel ?? "",
        enderecoServico: servico.enderecoServico ?? "",
        distritoInstalacao: servico.distritoInstalacao ?? "",
        inicioVigencia: safeDate(servico.inicioVigencia),
        terminoVigencia: safeDate(servico.terminoVigencia),
        tempoRestante: servico.tempoRestante ?? "",
        observacao: servico.observacao ?? "",
        planilhaReferencial: servico.planilhaReferencial?.toString() ?? "",
        aluguelOsc: servico.aluguelOsc?.toString() ?? "",
        iptuOsc: servico.iptuOsc?.toString() ?? "",
        totalRepasse: servico.totalRepasse?.toString() ?? "",
        dotacao: servico.dotacao ?? "",
      });
    }
  }, [servico, reset]);

  const createMutation = trpc.servicos.create.useMutation({
    onSuccess: () => {
      utils.servicos.list.invalidate();
      toast.success("Serviço criado com sucesso!");
      setLocation("/servicos");
    },
    onError: () => toast.error("Erro ao criar serviço."),
  });

  const updateMutation = trpc.servicos.update.useMutation({
    onSuccess: () => {
      utils.servicos.list.invalidate();
      utils.servicos.get.invalidate({ id: id! });
      toast.success("Serviço atualizado com sucesso!");
      setLocation(`/servicos/${id}`);
    },
    onError: () => toast.error("Erro ao atualizar serviço."),
  });

  const onSubmit = (data: FormData) => {
    const payload = {
      regiao: data.regiao || null,
      redeProtecao: data.redeProtecao || null,
      sas: data.sas || null,
      historico: data.historico || null,
      numeroEdital: data.numeroEdital || null,
      termoColaboracao: data.termoColaboracao || null,
      tipoCelebracao: data.tipoCelebracao || null,
      processoAtual: data.processoAtual || null,
      osc: data.osc || null,
      cnpj: data.cnpj || null,
      tipologia: data.tipologia || null,
      modalidade: data.modalidade || null,
      totalVagasHomologadas: data.totalVagasHomologadas ? parseInt(data.totalVagasHomologadas) : null,
      vagasDia: data.vagasDia ? parseInt(data.vagasDia) : null,
      vagasAcolhimentoNoite: data.vagasAcolhimentoNoite ? parseInt(data.vagasAcolhimentoNoite) : null,
      nomeFantasia: data.nomeFantasia || null,
      tipoImovel: data.tipoImovel || null,
      enderecoServico: data.enderecoServico || null,
      distritoInstalacao: data.distritoInstalacao || null,
      inicioVigencia: data.inicioVigencia ? new Date(data.inicioVigencia) : null,
      terminoVigencia: data.terminoVigencia ? new Date(data.terminoVigencia) : null,
      tempoRestante: data.tempoRestante || null,
      observacao: data.observacao || null,
      planilhaReferencial: data.planilhaReferencial ? parseFloat(data.planilhaReferencial) : null,
      aluguelOsc: data.aluguelOsc ? parseFloat(data.aluguelOsc) : null,
      iptuOsc: data.iptuOsc ? parseFloat(data.iptuOsc) : null,
      totalRepasse: data.totalRepasse ? parseFloat(data.totalRepasse) : null,
      dotacao: data.dotacao || null,
    };

    if (isEdit) {
      updateMutation.mutate({ id: id!, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  if (isEdit && isLoading) {
    return <div className="p-6"><div className="h-64 bg-muted rounded animate-pulse" /></div>;
  }

  if (!user) {
    return (
      <div className="p-6">
        <Card className="shadow-sm">
          <CardContent className="py-16 text-center">
            <Lock className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="font-medium mb-1">Acesso restrito</p>
            <p className="text-sm text-muted-foreground mb-4">Faça login para criar ou editar serviços.</p>
            <Button onClick={() => { window.location.href = getLoginUrl(); }}>Entrar no sistema</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const F = ({ label, name, type = "text", required = false, textarea = false, className = "" }: {
    label: string; name: keyof FormData; type?: string; required?: boolean; textarea?: boolean; className?: string;
  }) => (
    <div className={`space-y-1 ${className}`}>
      <Label htmlFor={name} className="text-xs font-medium">
        {label}{required && <span className="text-destructive ml-1">*</span>}
      </Label>
      {textarea ? (
        <Textarea id={name} {...register(name, { required })} className="text-sm min-h-[80px]" />
      ) : (
        <Input id={name} type={type} {...register(name, { required })} className="h-8 text-sm" />
      )}
    </div>
  );

  return (
    <div className="p-6 space-y-5 max-w-4xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setLocation(isEdit ? `/servicos/${id}` : "/servicos")}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-xl font-bold">{isEdit ? "Editar Serviço" : "Novo Serviço"}</h1>
          <p className="text-sm text-muted-foreground">
            {isEdit ? `Editando: ${servico?.nomeFantasia || servico?.osc}` : "Preencha os dados do novo serviço"}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Identificação */}
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Identificação</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <F label="OSC" name="osc" required className="md:col-span-2" />
            <F label="CNPJ" name="cnpj" />
            <F label="Nome Fantasia" name="nomeFantasia" />
            <F label="Tipologia" name="tipologia" className="md:col-span-2" />
            <F label="Modalidade" name="modalidade" className="md:col-span-2" />
            <F label="Tipo de Celebração" name="tipoCelebracao" />
            <F label="Nº Edital" name="numeroEdital" />
            <F label="Termo de Colaboração" name="termoColaboracao" />
            <F label="Processo Atual" name="processoAtual" />
          </CardContent>
        </Card>

        {/* Localização */}
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Localização</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <F label="Região" name="regiao" />
            <F label="SAS" name="sas" />
            <F label="Rede de Proteção" name="redeProtecao" />
            <F label="Distrito de Instalação" name="distritoInstalacao" />
            <F label="Endereço do Serviço" name="enderecoServico" className="md:col-span-2" />
            <F label="Tipo de Imóvel" name="tipoImovel" className="md:col-span-2" />
          </CardContent>
        </Card>

        {/* Vigência */}
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Vigência</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <F label="Início da Vigência" name="inicioVigencia" type="date" />
            <F label="Término da Vigência" name="terminoVigencia" type="date" />
            <F label="Tempo Restante" name="tempoRestante" />
          </CardContent>
        </Card>

        {/* Vagas */}
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Vagas</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <F label="Total Vagas Homologadas" name="totalVagasHomologadas" type="number" />
            <F label="Vagas Dia" name="vagasDia" type="number" />
            <F label="Vagas Acolhimento Noite" name="vagasAcolhimentoNoite" type="number" />
          </CardContent>
        </Card>

        {/* Financeiro */}
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Repasse Financeiro</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <F label="Planilha Referencial (R$)" name="planilhaReferencial" type="number" />
            <F label="Aluguel OSC (R$)" name="aluguelOsc" type="number" />
            <F label="IPTU OSC (R$)" name="iptuOsc" type="number" />
            <F label="Total Repasse (R$)" name="totalRepasse" type="number" />
            <F label="Dotação Orçamentária" name="dotacao" className="md:col-span-2" textarea />
          </CardContent>
        </Card>

        {/* Observações */}
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Observações e Histórico</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <F label="Observação" name="observacao" textarea />
            <F label="Histórico" name="historico" textarea />
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3 pb-6">
          <Button
            type="button"
            variant="outline"
            onClick={() => setLocation(isEdit ? `/servicos/${id}` : "/servicos")}
          >
            Cancelar
          </Button>
          <Button type="submit" disabled={isSubmitting || createMutation.isPending || updateMutation.isPending} className="gap-2">
            <Save className="w-4 h-4" />
            {isEdit ? "Salvar Alterações" : "Criar Serviço"}
          </Button>
        </div>
      </form>
    </div>
  );
}
