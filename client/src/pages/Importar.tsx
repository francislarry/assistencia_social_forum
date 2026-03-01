import { trpc } from "@/lib/trpc";
import { useState, useRef } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Upload, FileSpreadsheet, CheckCircle2, AlertCircle, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import * as XLSX from "xlsx";

type PreviewRow = {
  regiao?: string | null; redeProtecao?: string | null; sas?: string | null; osc?: string | null;
  cnpj?: string | null; tipologia?: string | null; modalidade?: string | null; nomeFantasia?: string | null;
  totalVagasHomologadas?: number | null; totalRepasse?: number | null;
  inicioVigencia?: Date | null; terminoVigencia?: Date | null;
  [key: string]: any;
};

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
  const n = Number(v);
  return isNaN(n) ? null : n;
}

function parseStr(v: any): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s || null;
}

export default function Importar() {
  const { user } = useAuth();
  const [preview, setPreview] = useState<PreviewRow[]>([]);
  const [fileName, setFileName] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [importStatus, setImportStatus] = useState<"idle" | "preview" | "success" | "error">("idle");
  const fileRef = useRef<HTMLInputElement>(null);
  const utils = trpc.useUtils();

  const bulkImport = trpc.servicos.bulkImport.useMutation({
    onSuccess: (data) => {
      setImportStatus("success");
      utils.servicos.list.invalidate();
      utils.dashboard.stats.invalidate();
      toast.success(`${data.inserted} serviços importados com sucesso!`);
    },
    onError: () => {
      setImportStatus("error");
      toast.error("Erro ao importar dados. Verifique o formato do arquivo.");
    },
  });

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
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, dateNF: "yyyy-mm-dd" }) as any[][];

        if (rows.length < 2) { toast.error("Planilha vazia ou sem dados."); return; }

        const headers = rows[0].map((h: any) => String(h ?? "").trim().toLowerCase());
        const dataRows = rows.slice(1).filter((r) => r.some((v) => v !== null && v !== undefined && v !== ""));

        const mapped: PreviewRow[] = dataRows.map((row) => {
          const get = (keys: string[]) => {
            for (const k of keys) {
              const idx = headers.findIndex((h) => h.includes(k));
              if (idx !== -1 && row[idx] !== undefined) return row[idx];
            }
            return null;
          };
          return {
            regiao: parseStr(get(["região", "regiao"])),
            redeProtecao: parseStr(get(["rede de proteção", "rede de protecao", "rede"])),
            sas: parseStr(get(["sas"])),
            historico: parseStr(get(["histórico", "historico"])),
            numeroEdital: parseStr(get(["número edital", "numero edital", "edital"])),
            termoColaboracao: parseStr(get(["termo de colaboração", "termo de colaboracao", "termo"])),
            tipoCelebracao: parseStr(get(["tipo de celebração", "tipo de celebracao", "celebração"])),
            processoAtual: parseStr(get(["processo atual", "processo"])),
            osc: parseStr(get(["osc"])),
            cnpj: parseStr(get(["cnpj"])),
            tipologia: parseStr(get(["tipologia"])),
            modalidade: parseStr(get(["modalidade"])),
            totalVagasHomologadas: parseNumber(get(["total de vagas", "vagas homologadas", "total vagas"])),
            vagasDia: parseNumber(get(["vagas dia"])),
            vagasAcolhimentoNoite: parseNumber(get(["vagas acolhimento", "vagas noite", "cama"])),
            nomeFantasia: parseStr(get(["nome fantasia"])),
            tipoImovel: parseStr(get(["tipo de imóvel", "tipo de imovel", "imóvel"])),
            enderecoServico: parseStr(get(["endereço do serviço", "endereco do servico", "endereço"])),
            distritoInstalacao: parseStr(get(["distrito", "distrito de instalação"])),
            inicioVigencia: parseExcelDate(get(["início da vigência", "inicio da vigencia", "início"])),
            terminoVigencia: parseExcelDate(get(["término da vigência", "termino da vigencia", "término"])),
            tempoRestante: parseStr(get(["tempo restante"])),
            observacao: parseStr(get(["observação", "observacao"])),
            planilhaReferencial: parseNumber(get(["planilha referencial"])),
            aluguelOsc: parseStr(get(["aluguel"])) ? parseNumber(get(["aluguel"])) : null,
            iptuOsc: parseStr(get(["iptu"])) ? parseNumber(get(["iptu"])) : null,
            totalRepasse: parseNumber(get(["total do repasse", "total repasse", "repasse"])),
            dotacao: parseStr(get(["dotação", "dotacao"])),
          };
        });

        setPreview(mapped);
        setImportStatus("preview");
      } catch (err) {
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
    bulkImport.mutate({ rows: preview as any });
  };

  if (user?.role !== "admin") {
    return (
      <div className="p-6">
        <Card className="shadow-sm">
          <CardContent className="py-16 text-center">
            <AlertCircle className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground font-medium">Acesso restrito a administradores.</p>
            <p className="text-xs text-muted-foreground mt-1">Apenas administradores podem importar dados.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-5 max-w-[1200px]">
      <div>
        <h1 className="text-2xl font-bold">Importar Planilha</h1>
        <p className="text-muted-foreground text-sm mt-0.5">
          Importe dados de serviços a partir de arquivos Excel (.xlsx, .xls)
        </p>
      </div>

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
              <p className="text-base font-medium text-foreground">
                Arraste e solte o arquivo aqui
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                ou clique para selecionar
              </p>
              <p className="text-xs text-muted-foreground mt-3">
                Formatos aceitos: .xlsx, .xls
              </p>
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
                {["Região", "Rede de Proteção", "SAS", "OSC", "CNPJ", "Tipologia", "Modalidade",
                  "Nome Fantasia", "Total de Vagas HOMOLOGADAS", "Início da Vigência",
                  "Término da Vigência", "Total do Repasse"].map((col) => (
                  <Badge key={col} variant="secondary" className="text-xs">{col}</Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      ) : importStatus === "success" ? (
        <Card className="shadow-sm border-green-200">
          <CardContent className="py-12 text-center">
            <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-foreground">Importação concluída!</h3>
            <p className="text-muted-foreground text-sm mt-1">
              {preview.length} registros foram importados com sucesso.
            </p>
            <Button className="mt-5" onClick={() => { setImportStatus("idle"); setPreview([]); setFileName(""); }}>
              Importar outro arquivo
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {/* Preview */}
      {importStatus === "preview" && preview.length > 0 && (
        <div className="space-y-4">
          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-primary" />
                  Prévia dos dados — {fileName}
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{preview.length} registros</Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0"
                    onClick={() => { setImportStatus("idle"); setPreview([]); setFileName(""); }}
                  >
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
            <Button
              variant="outline"
              onClick={() => { setImportStatus("idle"); setPreview([]); setFileName(""); }}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleImport}
              disabled={bulkImport.isPending}
              className="gap-2"
            >
              {bulkImport.isPending ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Importando...</>
              ) : (
                <><Upload className="w-4 h-4" /> Confirmar Importação ({preview.length} registros)</>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
