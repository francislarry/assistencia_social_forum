import { useState, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Upload, CheckCircle, AlertTriangle, FileSpreadsheet } from "lucide-react";
import * as XLSX from "xlsx";

interface ImportResult {
  inserted: number;
  updated: number;
  errors: number;
}

function cleanStr(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  if (!s || ["NONE", "NÃO HÁ", "N/A", "NÃO SE APLICA"].includes(s.toUpperCase())) return null;
  return s;
}

function parseProxManut(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const n = typeof v === "number" ? v : parseInt(String(v).trim());
  if (isNaN(n) || n < 2000 || n > 2040) return null;
  return n;
}

function parseSheet(wb: XLSX.WorkBook): { rows: Record<string, unknown>[] } {
  // Tenta aba BANCO (planilha 1) ou INSCRITAS (planilha 2)
  const sheetName = wb.SheetNames.find(n => n === "BANCO" || n === "INSCRITAS") ?? wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  
  // Detectar linha do cabeçalho
  const rawRows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1 }) as unknown[][];
  let headerIdx = 0;
  for (let i = 0; i < Math.min(5, rawRows.length); i++) {
    const row = rawRows[i] as unknown[];
    if (row && row.some(c => typeof c === "string" && (c.includes("INSCRIÇÃO") || c.includes("EXPEDIENTE")))) {
      headerIdx = i;
      break;
    }
  }
  
  const headers = (rawRows[headerIdx] as string[]).map(h => (h ? String(h).trim().toUpperCase() : ""));
  const dataRows = rawRows.slice(headerIdx + 1);
  
  const rows = dataRows
    .filter(row => Array.isArray(row) && row.some(c => c !== null && c !== undefined && c !== ""))
    .map(row => {
      const r: Record<string, unknown> = {};
      headers.forEach((h, i) => { r[h] = (row as unknown[])[i]; });
      return r;
    });
  
  return { rows };
}

function normalizeRow(r: Record<string, unknown>): Record<string, unknown> | null {
  // Suporte a ambos os formatos (BANCO e INSCRITAS)
  const inscricao = cleanStr(r["INSCRIÇÃO"] ?? r["EXPEDIENTE"]);
  if (!inscricao) return null;
  
  return {
    inscricao,
    tipoInscricao: cleanStr(r["TIPO DE INSCRIÇÃO"] ?? r["INSCRIÇÃO"]),
    status: cleanStr(r["STATUS"]),
    nome: cleanStr(r["NOME"]),
    cnpj: cleanStr(r["CNPJ"]),
    cnpjFilial: cleanStr(r["CNPJ FILIAL"]),
    descricao: cleanStr(r["DESCRIÇÃO DO SERV, PROG, PROJ "] ?? r["DESCRIÇÃO DO SERV, PROG, PROJ"]),
    sas: cleanStr(r["SAS"]),
    resolucaoInscricao: cleanStr(r["RESOLUÇÃO - INSCRIÇÃO"]),
    resolucaoAlteracao: cleanStr(r["RESOLUÇÃO DE ALTERAÇÃO E/OU INDEFERIMENTO E/OU CANCELAMENTO"]),
    resolucaoManutencoes: cleanStr(r["RESOLUÇÃO DAS MANUTENÇÕES"] ?? r["MANUTENÇÃO"]),
    statusManutencao: cleanStr(r["STATUS MANUTENÇÃO"] ?? r["STATUS MANUTENÇÃO"]),
    proximaManutencao: parseProxManut(r["PRÓXIMA MANUTENÇÃO"]),
    historicoEntrega: cleanStr(r["HISTÓRICO DE ENTREGA"]),
    enderecoSede: cleanStr(r["ENDEREÇO SEDE"]),
    enderecoFilial: cleanStr(r["ENDEREÇO FILIAL"]),
    email: cleanStr(r["E-MAIL"]),
  };
}

export default function ImportarComas() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<{ count: number; sample: string[] } | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const importar = trpc.comas.importar.useMutation();
  const utils = trpc.useUtils();

  async function handleFile(f: File) {
    setFile(f);
    setResult(null);
    setError(null);
    try {
      const buf = await f.arrayBuffer();
      const wb = XLSX.read(buf, { type: "array" });
      const { rows } = parseSheet(wb);
      const normalized = rows.map(normalizeRow).filter(Boolean) as Record<string, unknown>[];
      const sample = normalized.slice(0, 3).map(r => String(r.nome ?? r.inscricao ?? ""));
      setPreview({ count: normalized.length, sample });
    } catch (e) {
      setError("Erro ao ler o arquivo. Verifique se é uma planilha Excel válida.");
    }
  }

  async function handleImport() {
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: "array" });
      const { rows } = parseSheet(wb);
      const normalized = rows.map(normalizeRow).filter(Boolean) as Record<string, unknown>[];
      const res = await importar.mutateAsync({ rows: normalized as any });
      setResult(res);
      utils.comas.list.invalidate();
      utils.comas.dashboardStats.invalidate();
      utils.comas.filterOptions.invalidate();
    } catch (e: any) {
      setError(e?.message ?? "Erro ao importar. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-6 space-y-5 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Importar Inscrições COMAS</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Importe planilhas Excel do COMAS (formatos BANCO ou INSCRITAS). Os registros existentes serão atualizados automaticamente.
        </p>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-primary" />
            Selecionar Planilha
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-colors"
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files[0];
              if (f) handleFile(f);
            }}
          >
            <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
            <p className="text-sm font-medium">{file ? file.name : "Clique ou arraste a planilha aqui"}</p>
            <p className="text-xs text-muted-foreground mt-1">Formatos aceitos: .xlsx, .xls</p>
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
            />
          </div>

          {preview && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>{preview.count} registros</strong> encontrados na planilha.
                {preview.sample.length > 0 && (
                  <span className="text-muted-foreground"> Exemplos: {preview.sample.join(", ")}</span>
                )}
              </AlertDescription>
            </Alert>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {result && (
            <Alert>
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription>
                Importação concluída: <strong>{result.inserted} inseridos</strong>, <strong>{result.updated} atualizados</strong>
                {result.errors > 0 && <span className="text-red-600">, {result.errors} erros</span>}.
              </AlertDescription>
            </Alert>
          )}

          <Button
            onClick={handleImport}
            disabled={!file || !preview || loading}
            className="w-full"
          >
            {loading ? "Importando..." : `Importar ${preview ? preview.count + " registros" : ""}`}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Formatos Suportados</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p><strong>Planilha BANCO (INSCRIÇÕESATIVASCOMAS-SP.xlsx):</strong> Aba "BANCO" com colunas INSCRIÇÃO, TIPO DE INSCRIÇÃO, STATUS, NOME, CNPJ, CNPJ FILIAL, DESCRIÇÃO, SAS, RESOLUÇÃO - INSCRIÇÃO, RESOLUÇÃO DAS MANUTENÇÕES, STATUS MANUTENÇÃO, PRÓXIMA MANUTENÇÃO, HISTÓRICO DE ENTREGA.</p>
          <p><strong>Planilha INSCRITAS (inscritas_COMAS_2.xlsx):</strong> Aba "INSCRITAS" com colunas EXPEDIENTE, NOME, CNPJ, INSCRIÇÃO, STATUS, RESOLUÇÃO - INSCRIÇÃO, DESCRIÇÃO, SAS, MANUTENÇÃO, ENDEREÇO SEDE, ENDEREÇO FILIAL, E-MAIL.</p>
        </CardContent>
      </Card>
    </div>
  );
}
