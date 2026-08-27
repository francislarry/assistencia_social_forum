import XLSXmod from "xlsx";

const XLSX = XLSXmod.default || XLSXmod;
const arquivo = process.argv[2] ?? "/home/ubuntu/upload/07_ResumodasParcerias_Julho_2026v2.xlsx";
const nomes = ["Por SAS", "Por Proteção", "Serviços Região Central", "PopRUA Serv e Acolhimento CAMA", "Demais Serv Acolhimento CAMA", "Organizações"];
const workbook = XLSX.readFile(arquivo, { cellDates: true });

for (const nome of nomes) {
  const aba = workbook.Sheets[nome];
  if (!aba) continue;
  const linhas = XLSX.utils.sheet_to_json(aba, { header: 1, raw: true, defval: null });
  console.log(`\n=== ${nome} (${Math.max(linhas.length - 1, 0)} linhas de dados) ===`);
  console.log("Início:");
  console.log(JSON.stringify(linhas.slice(0, 6)));
  console.log("Final:");
  console.log(JSON.stringify(linhas.slice(-6)));
}
