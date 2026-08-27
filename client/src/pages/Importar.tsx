import { trpc } from "@/lib/trpc";
import { useState, useRef } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Upload, FileSpreadsheet, CheckCircle2, AlertCircle, X, Loader2, RefreshCw, Plus } from "lucide-react";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import DashboardLayout from "@/components/DashboardLayout";

type PreviewRow = {
  regiao?: string | null; redeProtecao?: string | null; sas?: string | null; osc?: string | null;
  cnpj?: string | null; tipologia?: string | null; modalidade?: string | null; nomeFantasia?: string | null;
  totalVagasHomologadas?: number | null; totalRepasse?: number | null;
  inicioVigencia?: Date | null; terminoVigencia?: Date | null;
  processoAtual?: string | null;
  [key: string]: any;
};

type ImportMode = "upsert" | "insert";
type GestorImportado = {
  sas?: string | null; termoColaboracao?: string | null; processoAtual?: string | null;
  organizacao?: string | null; cnpj?: string | null; emailOsc?: string | null;
  representanteLegal?: string | null; enderecoOsc?: string | null; tipoServico?: string | null;
  modalidade?: string | null; enderecoServico?: string | null; distritoInstalacao?: string | null;
  gestorParceria?: string | null; suplente?: string | null;
};
type ObservacaoImportada = {
  sasUnidade?: string | null; tc?: string | null; processo?: string | null; organizacao?: string | null;
  tipologia?: string | null; modalidade?: string | null; vagas?: number | null;
  nomeFantasia?: string | null; observacao?: string | null;
};
type ImportResult = {
  inserted: number; updated: number; unchanged: number; errors: number;
  arquivados?: number; gestores?: { inserted: number; updated: number; errors: number }; observacoesAtualizadas?: number;
} | { inserted: number };

function parseExcelDate(v: any): Date | null {
  if (!v) return null;
  if (v instanceof Date) return v;
  if (typeof v === "number") {
    const d = new Date((v - 25569) * 86400 * 1000);
    if (!isNaN(d.getTime()) && d.getFullYear() > 1900) return d;
  }
  if (typeof v === "string") {
    const d = new Date(v);
    if (!isNaN(d.getTime())) return d;
  }
  return null;
}

function parseNumber(v: any): number | null {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "number") return isNaN(v) ? null : v;
  const normalized = String(v)
    .trim()
    .replace(/R\$/gi, "")
    .replace(/\s/g, "")
    .replace(/\.(?=\d{3}(?:\D|$))/g, "")
    .replace(",", ".")
    .replace(/[^0-9.-]/g, "");
  const n = Number(normalized);
  return isNaN(n) ? null : n;
}

function parseStr(v: any): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s || null;
}

function getCell(row: any[], headers: string[], keys: string[]) {
  for (const key of keys) {
    const index = headers.findIndex((header) => header.includes(key));
    if (index !== -1 && row[index] !== undefined) return row[index];
  }
  return null;
}

function inferirMesReferencia(fileName: string): string | undefined {
  const year = fileName.match(/20\d{2}/)?.[0];
  if (!year) return undefined;
  const months: Record<string, string> = {
    janeiro: "01", fevereiro: "02", marco: "03", março: "03", abril: "04", maio: "05", junho: "06",
    julho: "07", agosto: "08", setembro: "09", outubro: "10", novembro: "11", dezembro: "12",
  };
  const lower = fileName.toLocaleLowerCase("pt-BR");
  const month = Object.entries(months).find(([name]) => lower.includes(name))?.[1];
  return month ? `${year}-${month}` : undefined;
}

export default function Importar() {
  const { user } = useAuth();
  const [preview, setPreview] = useState<PreviewRow[]>([]);
  const [fileName, setFileName] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [importMode, setImportMode] = useState<ImportMode>("upsert");
  const [importStatus, setImportStatus] = useState<"idle" | "preview" | "success" | "error">("idle");
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [gestores, setGestores] = useState<GestorImportado[] | undefined>();
  const [observacoes, setObservacoes] = useState<ObservacaoImportada[] | undefined>();
  const fileRef = useRef<HTMLInputElement>(null);
  const utils = trpc.useUtils();

  const upsertImport = trpc.servicos.upsertImport.useMutation({
    onSuccess: (data) => {
      setImportStatus("success");
      setImportResult(data);
      utils.servicos.list.invalidate();
      utils.dashboard.stats.invalidate();
      toast.success(`Importação concluída: ${data.inserted} inseridos, ${data.updated} atualizados.`);
    },
    onError: () => {
      setImportStatus("error");
      toast.error("Erro ao importar dados. Verifique o formato do arquivo.");
    },
  });

  const bulkImport = trpc.servicos.bulkImport.useMutation({
    onSuccess: (data) => {
      setImportStatus("success");
      setImportResult(data);
      utils.servicos.list.invalidate();
      utils.dashboard.stats.invalidate();
      toast.success(`${data.inserted} serviços inseridos com sucesso!`);
    },
    onError: () => {
      setImportStatus("error");
      toast.error("Erro ao importar dados. Verifique o formato do arquivo.");
    },
  });

  const isLoading = upsertImport.isPending || bulkImport.isPending;

  const processFile = (file: File) => {
    if (!file.name.match(/\.(xlsx|xls)$/i)) {
      toast.error("Por favor, envie um arquivo Excel (.xlsx ou .xls).");
      return;
    }
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: "array", cellDates: true });
        const ws = wb.Sheets["Serviços"] ?? wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, dateNF: "yyyy-mm-dd" }) as any[][];

        if (rows.length < 2) { toast.error("Planilha vazia ou sem dados."); return; }

        const headers = rows[0].map((h: any) => String(h ?? "").trim().toLowerCase());
        const dataRows = rows.slice(1).filter((r) => r.some((v) => v !== null && v !== undefined && v !== ""));

        const mapped: PreviewRow[] = dataRows.map((row) => {
          const get = (keys: string[]) => getCell(row, headers, keys);
          const vagasPopRua = parseNumber(get(["poprua vagas acolhimento noite", "vagas acolhimento"]));
          const vagasDemais = parseNumber(get(["demais serviços de acolhimento noite", "demais servicos de acolhimento noite"]));
          return {
            regiao: parseStr(get(["região", "regiao"])),
            redeProtecao: parseStr(get(["rede de proteção", "rede de protecao", "rede"])),
            // Planilha de transparência: "SAS - SUPERVISÃO DE ASSISTENCIA SOCIAL"
            sas: parseStr(get(["sas"])),
            historico: parseStr(get(["histórico", "historico"])),
            // Planilha de transparência: "Nº DO EDITAL"
            numeroEdital: parseStr(get(["número edital", "numero edital", "edital", "nº do edital", "no do edital"])),
            // Planilha de transparência: "TC - TERMO DE COLABORAÇÃO"
            termoColaboracao: parseStr(get(["termo de colaboração", "termo de colaboracao", "termo", "tc - termo"])),
            tipoCelebracao: parseStr(get(["tipo de celebração", "tipo de celebracao", "celebração"])),
            // Planilha de transparência: "Nº DO PROCESSO"
            processoAtual: parseStr(get(["processo atual", "processo", "nº do processo", "no do processo"])),
            // Planilha de transparência: "OSC - ORGANIZAÇÃO DA SOCIEDADE CIVIL"
            osc: parseStr(get(["osc"])),
            cnpj: parseStr(get(["cnpj"])),
            // Planilha de transparência: "TIPOLOGIA DO SERVIÇO"
            tipologia: parseStr(get(["tipologia"])),
            // Planilha de transparência: "MODALIDADE DO SERVIÇO"
            modalidade: parseStr(get(["modalidade"])),
            // Planilha de transparência: "VAGAS HOMOLOGADAS"
            totalVagasHomologadas: parseNumber(get(["total de vagas", "vagas homologadas", "total vagas"])),
            vagasDia: parseNumber(get(["vagas dia"])),
            // A planilha separa PopRUA e demais serviços; o banco consolida ambas as modalidades de cama.
            vagasAcolhimentoNoite: vagasPopRua === null && vagasDemais === null ? null : (vagasPopRua ?? 0) + (vagasDemais ?? 0),
            // Planilha de transparência: "NOME FANTASIA DO SERVIÇO"
            nomeFantasia: parseStr(get(["nome fantasia"])),
            tipoImovel: parseStr(get(["tipo de imóvel", "tipo de imovel", "imóvel"])),
            enderecoServico: parseStr(get(["endereço do serviço", "endereco do servico", "endereço"])),
            distritoInstalacao: parseStr(get(["distrito", "distrito de instalação"])),
            // Planilha de transparência: "INICIO DA VIGENCIA" e "TERMINO DA VIGENCIA"
            inicioVigencia: parseExcelDate(get(["início da vigência", "inicio da vigencia", "início", "inicio da vigencia"])),
            terminoVigencia: parseExcelDate(get(["término da vigência", "termino da vigencia", "término", "termino da vigencia"])),
            tempoRestante: parseStr(get(["tempo restante"])),
            observacao: parseStr(get(["observação", "observacao"])),
            planilhaReferencial: parseNumber(get(["planilha referencial"])),
            aluguelOsc: parseStr(get(["aluguel"])) ? parseNumber(get(["aluguel"])) : null,
            iptuOsc: parseStr(get(["iptu"])) ? parseNumber(get(["iptu"])) : null,
            // CORREÇÃO: Planilha de transparência usa "VALOR DO REPASSE MENSAL"
            // O sistema buscava apenas "repasse" mas não encontrava "valor do repasse mensal"
            totalRepasse: parseNumber(get(["valor do repasse mensal", "total do repasse", "total repasse", "repasse mensal", "repasse"])),
            // Planilha de transparência: "Nº DA DOTAÇÃO"
            dotacao: parseStr(get(["dotação", "dotacao", "nº da dotação", "no da dotacao"])),
          };
        });

        const wsGestores = wb.Sheets["Gestores da Parceria"];
        if (wsGestores) {
          const rowsGestores = XLSX.utils.sheet_to_json(wsGestores, { header: 1, raw: true, dateNF: "yyyy-mm-dd" }) as any[][];
          const headersGestores = (rowsGestores[0] ?? []).map((header) => String(header ?? "").trim().toLocaleLowerCase("pt-BR"));
          setGestores(rowsGestores.slice(1).filter((row) => row.some((cell) => cell !== null && cell !== undefined && cell !== "")).map((row) => ({
            sas: parseStr(getCell(row, headersGestores, ["sas"])),
            termoColaboracao: parseStr(getCell(row, headersGestores, ["termo colaboração", "termo colaboracao"])),
            processoAtual: parseStr(getCell(row, headersGestores, ["processo atual", "processo"])),
            organizacao: parseStr(getCell(row, headersGestores, ["organização", "organizacao"])),
            cnpj: parseStr(getCell(row, headersGestores, ["cnpj"])),
            emailOsc: parseStr(getCell(row, headersGestores, ["email da osc"])),
            representanteLegal: parseStr(getCell(row, headersGestores, ["presidente ou representante legal"])),
            enderecoOsc: parseStr(getCell(row, headersGestores, ["endereço da osc", "endereco da osc"])),
            tipoServico: parseStr(getCell(row, headersGestores, ["tipo de serviço", "tipo de servico"])),
            modalidade: parseStr(getCell(row, headersGestores, ["modalidade"])),
            enderecoServico: parseStr(getCell(row, headersGestores, ["endereço do serviço", "endereco do servico"])),
            distritoInstalacao: parseStr(getCell(row, headersGestores, ["distrito"])),
            gestorParceria: parseStr(getCell(row, headersGestores, ["gestor(a) da parceria"])),
            suplente: parseStr(getCell(row, headersGestores, ["suplente"])),
          })));
        } else {
          setGestores(undefined);
        }

        const wsObs = wb.Sheets["Obs do Mês"];
        if (wsObs) {
          const rowsObs = XLSX.utils.sheet_to_json(wsObs, { header: 1, raw: true, dateNF: "yyyy-mm-dd" }) as any[][];
          const headersObs = (rowsObs[0] ?? []).map((header) => String(header ?? "").trim().toLocaleLowerCase("pt-BR"));
          setObservacoes(rowsObs.slice(1).filter((row) => row.some((cell) => cell !== null && cell !== undefined && cell !== "")).map((row) => ({
            sasUnidade: parseStr(getCell(row, headersObs, ["sas/unidade", "sas"])),
            tc: parseStr(getCell(row, headersObs, ["tc"])),
            processo: parseStr(getCell(row, headersObs, ["processo"])),
            organizacao: parseStr(getCell(row, headersObs, ["organização", "organizacao"])),
            tipologia: parseStr(getCell(row, headersObs, ["tipologia"])),
            modalidade: parseStr(getCell(row, headersObs, ["modalidade"])),
            vagas: parseNumber(getCell(row, headersObs, ["vagas"])),
            nomeFantasia: parseStr(getCell(row, headersObs, ["nome fantasia"])),
            observacao: parseStr(getCell(row, headersObs, ["observação", "observacao"])),
          })));
        } else {
          setObservacoes(undefined);
        }

        setPreview(mapped);
        setImportStatus("preview");
      } catch {
        toast.error("Erro ao processar o arquivo. Verifique se é um Excel válido.");
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  const handleImport = () => {
    if (!preview.length) return;
    if (importMode === "upsert") {
      upsertImport.mutate({
        rows: preview as any,
        gestores,
        observacoes,
        nomeArquivo: fileName,
        mesReferencia: inferirMesReferencia(fileName),
      });
    } else {
      bulkImport.mutate({ rows: preview as any });
    }
  };

  const reset = () => {
    setImportStatus("idle");
    setPreview([]);
    setFileName("");
    setImportResult(null);
    setGestores(undefined);
    setObservacoes(undefined);
  };

  if (user?.role !== "admin") {
    return (
      <DashboardLayout>
        <div className="p-6">
          <Card className="shadow-sm">
            <CardContent className="py-16 text-center">
              <AlertCircle className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground font-medium">Acesso restrito a administradores.</p>
              <p className="text-xs text-muted-foreground mt-1">Apenas administradores podem importar dados.</p>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6 space-y-5 max-w-[1200px]">
        <div>
          <h1 className="text-2xl font-bold">Importar Planilha</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Importe ou atualize dados de serviços a partir de arquivos Excel (.xlsx, .xls)
          </p>
        </div>

        {/* Modo de importação */}
        {(importStatus === "idle" || importStatus === "error") && (
          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Modo de Importação</CardTitle>
              <CardDescription>
                Escolha como os dados da planilha serão processados.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RadioGroup value={importMode} onValueChange={(v) => setImportMode(v as ImportMode)} className="space-y-3">
                <div className={`flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-colors ${importMode === "upsert" ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"}`}
                  onClick={() => setImportMode("upsert")}>
                  <RadioGroupItem value="upsert" id="upsert" className="mt-0.5" />
                  <div>
                    <Label htmlFor="upsert" className="font-semibold cursor-pointer flex items-center gap-2">
                      <RefreshCw className="h-4 w-4 text-primary" />
                      Atualização Mensal (Recomendado)
                    </Label>
                    <p className="text-sm text-muted-foreground mt-1">
                      Atualiza registros existentes e insere novos. Usa o número do processo como chave única.
                      Ideal para a planilha mensal da SMADS — mantém o histórico e não duplica dados.
                    </p>
                  </div>
                </div>
                <div className={`flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-colors ${importMode === "insert" ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"}`}
                  onClick={() => setImportMode("insert")}>
                  <RadioGroupItem value="insert" id="insert" className="mt-0.5" />
                  <div>
                    <Label htmlFor="insert" className="font-semibold cursor-pointer flex items-center gap-2">
                      <Plus className="h-4 w-4 text-orange-500" />
                      Inserção Direta
                    </Label>
                    <p className="text-sm text-muted-foreground mt-1">
                      Insere todos os registros como novos, sem verificar duplicatas.
                      Use apenas para adicionar dados complementares que não existem na base.
                    </p>
                  </div>
                </div>
              </RadioGroup>
            </CardContent>
          </Card>
        )}

        {/* Upload Area */}
        {importStatus === "idle" || importStatus === "error" ? (
          <Card className="shadow-sm">
            <CardContent className="p-6">
              <div
                className={`border-2 border-dashed rounded-xl p-12 text-center transition-colors cursor-pointer ${
                  isDragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/30"
                }`}
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileRef.current?.click()}
              >
                <FileSpreadsheet className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-base font-medium text-foreground">Arraste e solte o arquivo aqui</p>
                <p className="text-sm text-muted-foreground mt-1">ou clique para selecionar</p>
                <p className="text-xs text-muted-foreground mt-3">Formatos aceitos: .xlsx, .xls</p>
                <Button className="mt-4 gap-2" variant="outline">
                  <Upload className="w-4 h-4" /> Selecionar Arquivo
                </Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".xlsx,.xls"
                  className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) processFile(f); }}
                />
              </div>

              <div className="mt-5 p-4 bg-muted/50 rounded-lg">
                <p className="text-xs font-semibold text-foreground mb-2">Colunas esperadas na planilha:</p>
                <div className="flex flex-wrap gap-1.5">
                  {["Região", "Rede de Proteção", "SAS", "Processo Atual", "OSC", "CNPJ", "Tipologia",
                    "Nome Fantasia", "Total de Vagas HOMOLOGADAS", "Início da Vigência",
                    "Término da Vigência", "Total do Repasse"].map((col) => (
                    <Badge key={col} variant="secondary" className="text-xs">{col}</Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        ) : importStatus === "success" && importResult ? (
          <Card className="shadow-sm border-green-200">
            <CardContent className="py-12 text-center">
              <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-foreground">Importação concluída!</h3>
              {"updated" in importResult ? (
                <>
                  <div className="flex justify-center gap-6 mt-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">{importResult.inserted}</div>
                      <div className="text-xs text-muted-foreground">Novos registros</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">{importResult.updated}</div>
                      <div className="text-xs text-muted-foreground">Atualizados</div>
                    </div>
                    {importResult.errors > 0 && (
                      <div className="text-center">
                        <div className="text-2xl font-bold text-red-500">{importResult.errors}</div>
                        <div className="text-xs text-muted-foreground">Erros</div>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-4">
                    {importResult.arquivados ? `${importResult.arquivados} registros ausentes foram mantidos no Histórico / Encerrados.` : ""}
                    {importResult.gestores ? ` ${importResult.gestores.inserted + importResult.gestores.updated} gestores sincronizados.` : ""}
                    {importResult.observacoesAtualizadas !== undefined ? ` ${importResult.observacoesAtualizadas} observações do mês atualizadas.` : ""}
                  </p>
                </>
              ) : (
                <p className="text-muted-foreground text-sm mt-1">
                  {importResult.inserted} registros inseridos com sucesso.
                </p>
              )}
              <Button className="mt-6" onClick={reset}>Importar outro arquivo</Button>
            </CardContent>
          </Card>
        ) : null}

        {/* Preview */}
        {importStatus === "preview" && preview.length > 0 && (
          <div className="space-y-4">
            <Card className="shadow-sm border-blue-100">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  {importMode === "upsert" ? (
                    <RefreshCw className="h-5 w-5 text-primary shrink-0" />
                  ) : (
                    <Plus className="h-5 w-5 text-orange-500 shrink-0" />
                  )}
                  <div>
                    <p className="text-sm font-semibold">
                      {importMode === "upsert" ? "Modo: Atualização Mensal" : "Modo: Inserção Direta"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {importMode === "upsert"
                        ? "Registros com mesmo número de processo serão atualizados. Novos processos serão inseridos."
                        : "Todos os registros serão inseridos como novos, independente de duplicatas."}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-primary" />
                    Prévia dos dados — {fileName}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{preview.length} registros</Badge>
                    {gestores && <Badge variant="secondary">{gestores.length} gestores</Badge>}
                    {observacoes && <Badge variant="secondary">{observacoes.length} obs. do mês</Badge>}
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={reset}>
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
                  <Table>
                    <TableHeader className="sticky top-0 bg-muted/80 backdrop-blur">
                      <TableRow>
                        <TableHead className="text-xs">#</TableHead>
                        <TableHead className="text-xs">Processo</TableHead>
                        <TableHead className="text-xs">Região</TableHead>
                        <TableHead className="text-xs">SAS</TableHead>
                        <TableHead className="text-xs">OSC</TableHead>
                        <TableHead className="text-xs">Nome Fantasia</TableHead>
                        <TableHead className="text-xs">Tipologia</TableHead>
                        <TableHead className="text-xs">Vagas</TableHead>
                        <TableHead className="text-xs">Repasse</TableHead>
                        <TableHead className="text-xs">Início</TableHead>
                        <TableHead className="text-xs">Término</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {preview.slice(0, 50).map((row, i) => (
                        <TableRow key={i}>
                          <TableCell className="text-xs text-muted-foreground">{i + 1}</TableCell>
                          <TableCell className="text-xs font-mono max-w-[120px] truncate">{row.processoAtual || "—"}</TableCell>
                          <TableCell className="text-xs">{row.regiao || "—"}</TableCell>
                          <TableCell className="text-xs">{row.sas || "—"}</TableCell>
                          <TableCell className="text-xs max-w-[180px] truncate" title={row.osc ?? ""}>{row.osc || "—"}</TableCell>
                          <TableCell className="text-xs max-w-[150px] truncate">{row.nomeFantasia || "—"}</TableCell>
                          <TableCell className="text-xs max-w-[150px] truncate" title={row.tipologia ?? ""}>{row.tipologia || "—"}</TableCell>
                          <TableCell className="text-xs text-right">{row.totalVagasHomologadas ?? "—"}</TableCell>
                          <TableCell className="text-xs text-right">
                            {row.totalRepasse ? new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(row.totalRepasse) : "—"}
                          </TableCell>
                          <TableCell className="text-xs">
                            {row.inicioVigencia ? new Date(row.inicioVigencia).toLocaleDateString("pt-BR") : "—"}
                          </TableCell>
                          <TableCell className="text-xs">
                            {row.terminoVigencia ? new Date(row.terminoVigencia).toLocaleDateString("pt-BR") : "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                {preview.length > 50 && (
                  <p className="text-xs text-muted-foreground text-center py-2 border-t">
                    Mostrando 50 de {preview.length} registros
                  </p>
                )}
              </CardContent>
            </Card>

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={reset}>Cancelar</Button>
              <Button onClick={handleImport} disabled={isLoading} className="gap-2">
                {isLoading ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Processando...</>
                ) : importMode === "upsert" ? (
                  <><RefreshCw className="w-4 h-4" /> Atualizar Base ({preview.length} registros)</>
                ) : (
                  <><Upload className="w-4 h-4" /> Inserir Registros ({preview.length})</>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
