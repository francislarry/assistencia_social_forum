import { useState, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Upload, FileSpreadsheet, CheckCircle, AlertCircle, Info } from "lucide-react";
import * as XLSX from "xlsx";

interface ParsedRow {
  processoSei?: string | null;
  empresa?: string | null;
  objetoEspecifico?: string | null;
  objetoDetalhado?: string | null;
  tipoObjeto?: string | null;
  instrumento?: string | null;
  modalidade?: string | null;
  contratoOuAta?: string | null;
  inicioContrato?: Date | null;
  terminoVigencia?: Date | null;
  valor?: number | null;
  dotacao?: string | null;
  ano?: number | null;
}

function parseDate(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Date) return isNaN(val.getTime()) ? null : val;
  const s = String(val).trim();
  // Excel serial number
  if (/^\d+$/.test(s)) {
    const n = parseInt(s);
    if (n > 40000 && n < 60000) {
      const d = new Date((n - 25569) * 86400 * 1000);
      return isNaN(d.getTime()) ? null : d;
    }
  }
  for (const fmt of ["dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd"]) {
    const parts = s.split(/[\/\-]/);
    if (parts.length === 3) {
      const [a, b, c] = parts.map(Number);
      let d: Date | null = null;
      if (fmt === "dd/MM/yyyy") d = new Date(c, b - 1, a);
      else if (fmt === "MM/dd/yyyy") d = new Date(c, a - 1, b);
      else d = new Date(a, b - 1, c);
      if (d && !isNaN(d.getTime())) return d;
    }
  }
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

function parseValor(val: unknown): number | null {
  if (val == null) return null;
  if (typeof val === "number") return val;
  const s = String(val).replace(/R\$|\s/g, "").replace(/\./g, "").replace(",", ".");
  const n = parseFloat(s);
  return isNaN(n) ? null : n;
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
}

function parseXlsx(buffer: ArrayBuffer, anoDefault: number): ParsedRow[] {
  const wb = XLSX.read(buffer, { type: "array", cellDates: true });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const raw: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });
  if (raw.length < 2) return [];

  const headers = (raw[0] as string[]).map(normalizeHeader);
  const find = (...keys: string[]) => {
    for (const k of keys) {
      const idx = headers.findIndex(h => h.includes(k));
      if (idx >= 0) return idx;
    }
    return -1;
  };

  const iProcesso = find("processo sei", "processo");
  const iEmpresa = find("empresa");
  const iObjEsp = find("objeto especifico", "objeto especif");
  const iObjDet = find("objeto detalhado");
  const iTipo = find("tipo do objeto", "tipo objeto");
  const iInstrumento = find("instrumento");
  const iModalidade = find("modalidade");
  const iContratoAta = find("contrato ou ata", "contrato/ata");
  const iInicio = find("inicio contrato", "inicio prorrog", "inicio da vigencia", "inicio vigencia");
  const iTermino = find("termino", "vencimento", "vigencia");
  const iValor = find("valor");
  const iDotacao = find("dotacao", "dotação");

  const rows: ParsedRow[] = [];
  for (let i = 1; i < raw.length; i++) {
    const row = raw[i] as unknown[];
    if (!row || row.every(c => c == null || c === "")) continue;
    const get = (idx: number) => (idx >= 0 ? row[idx] : null);
    const processoSei = get(iProcesso) ? String(get(iProcesso)).trim() : null;
    const empresa = get(iEmpresa) ? String(get(iEmpresa)).trim() : null;
    if (!processoSei && !empresa) continue;

    // Detect ano from processoSei or use default
    let ano = anoDefault;
    if (processoSei) {
      const m = processoSei.match(/\.(20\d{2})\//);
      if (m) ano = parseInt(m[1]);
    }

    rows.push({
      processoSei,
      empresa,
      objetoEspecifico: get(iObjEsp) ? String(get(iObjEsp)).trim().slice(0, 256) : null,
      objetoDetalhado: get(iObjDet) ? String(get(iObjDet)).trim() : null,
      tipoObjeto: get(iTipo) ? String(get(iTipo)).trim() : null,
      instrumento: get(iInstrumento) ? String(get(iInstrumento)).trim().replace(/\n/g, " ") : null,
      modalidade: get(iModalidade) ? String(get(iModalidade)).trim() : null,
      contratoOuAta: get(iContratoAta) ? String(get(iContratoAta)).trim() : "CONTRATO",
      inicioContrato: parseDate(get(iInicio)),
      terminoVigencia: parseDate(get(iTermino)),
      valor: parseValor(get(iValor)),
      dotacao: get(iDotacao) ? String(get(iDotacao)).trim() : null,
      ano,
    });
  }
  return rows;
}

export default function ImportarContratos() {
  const { user } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<ParsedRow[] | null>(null);
  const [fileName, setFileName] = useState("");
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ inserted: number; updated: number; errors: number } | null>(null);

  const importarMutation = trpc.contratos.importar.useMutation();
  const utils = trpc.useUtils();

  if (!user || user.role !== "admin") {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="pt-6 flex items-center gap-3 text-muted-foreground">
            <AlertCircle className="h-5 w-5" />
            <span>Acesso restrito a administradores.</span>
          </CardContent>
        </Card>
      </div>
    );
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setResult(null);
    const buffer = await file.arrayBuffer();
    const anoDefault = new Date().getFullYear();
    const rows = parseXlsx(buffer, anoDefault);
    setPreview(rows);
  }

  async function handleImport() {
    if (!preview || preview.length === 0) return;
    setImporting(true);
    try {
      const res = await importarMutation.mutateAsync({ rows: preview as any });
      setResult(res);
      utils.contratos.list.invalidate();
      utils.contratos.dashboardStats.invalidate();
      toast.success(`Importação concluída: ${res.inserted} inseridos, ${res.updated} atualizados.`);
      setPreview(null);
      setFileName("");
      if (fileRef.current) fileRef.current.value = "";
    } catch (err: any) {
      toast.error("Erro na importação: " + (err.message ?? "Tente novamente."));
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="p-6 space-y-5 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">Importar Contratos</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Importe planilhas Excel de contratos administrativos da SMADS (2024, 2025, 2026...).
        </p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Info className="h-4 w-4 text-primary" />
            Colunas reconhecidas automaticamente
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-1.5">
            {["PROCESSO SEI", "EMPRESA", "OBJETO ESPECIFICO", "OBJETO DETALHADO", "TIPO DO OBJETO",
              "INSTRUMENTO", "MODALIDADE", "CONTRATO OU ATA", "INICIO CONTRATO", "TÉRMINO VIGÊNCIA",
              "VALOR", "DOTAÇÃO"].map(col => (
              <Badge key={col} variant="secondary" className="text-xs font-mono">{col}</Badge>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            O sistema detecta as colunas automaticamente, mesmo com variações de nome ou ordem.
            Registros existentes são atualizados pelo Processo SEI + Ano (upsert inteligente).
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-5 space-y-4">
          <div
            className="border-2 border-dashed border-muted-foreground/30 rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-colors"
            onClick={() => fileRef.current?.click()}
          >
            <FileSpreadsheet className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
            <p className="text-sm font-medium">{fileName || "Clique para selecionar a planilha"}</p>
            <p className="text-xs text-muted-foreground mt-1">.xlsx ou .xls</p>
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={handleFile}
            />
          </div>

          {preview && preview.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">{preview.length} registros detectados</p>
                <Button onClick={handleImport} disabled={importing} className="gap-2">
                  <Upload className="h-4 w-4" />
                  {importing ? "Importando..." : "Confirmar Importação"}
                </Button>
              </div>
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left p-2 font-medium">Processo SEI</th>
                      <th className="text-left p-2 font-medium">Empresa</th>
                      <th className="text-left p-2 font-medium">Objeto</th>
                      <th className="text-left p-2 font-medium">Ano</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.slice(0, 10).map((row, i) => (
                      <tr key={i} className="border-t">
                        <td className="p-2 font-mono text-muted-foreground">{row.processoSei || "—"}</td>
                        <td className="p-2 max-w-[180px] truncate">{row.empresa || "—"}</td>
                        <td className="p-2 max-w-[200px] truncate">{row.objetoEspecifico || row.objetoDetalhado || "—"}</td>
                        <td className="p-2">{row.ano || "—"}</td>
                      </tr>
                    ))}
                    {preview.length > 10 && (
                      <tr className="border-t">
                        <td colSpan={4} className="p-2 text-center text-muted-foreground">
                          ... e mais {preview.length - 10} registros
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {result && (
            <div className="flex items-center gap-3 p-4 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg">
              <CheckCircle className="h-5 w-5 text-green-600 shrink-0" />
              <div className="text-sm">
                <p className="font-medium text-green-800 dark:text-green-200">Importação concluída com sucesso!</p>
                <p className="text-green-700 dark:text-green-300 mt-0.5">
                  {result.inserted} inseridos · {result.updated} atualizados
                  {result.errors > 0 && ` · ${result.errors} erros`}
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
