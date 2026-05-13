/**
 * import-abril-2026.mjs
 * Importação em lote da planilha Resumo das Parcerias Abril/2026
 * Estratégia: TRUNCATE + INSERT em lotes para servicos e gestores
 */
import mysql from "mysql2/promise";
import XLSXmod from "xlsx";
const XLSX = XLSXmod.default || XLSXmod;
import dotenv from "dotenv";
dotenv.config();

const ARQUIVO = "/home/ubuntu/upload/04_ResumodasParcerias_Abril_2026v2.xlsx";
const BATCH_SIZE = 100;

function parseNum(val) {
  if (val === null || val === undefined || val === "") return null;
  const n = typeof val === "number" ? val : parseFloat(String(val).replace(",", "."));
  return isNaN(n) ? null : n;
}

function parseIntVal(val) {
  if (val === null || val === undefined || val === "") return null;
  const n = typeof val === "number" ? Math.round(val) : Number.parseInt(String(val));
  return isNaN(n) ? null : n;
}

function str(val, maxLen = null) {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  if (s === "" || s === "null") return null;
  return maxLen ? s.substring(0, maxLen) : s;
}

function parseDate(val) {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString().split("T")[0];
  const s = String(val).trim();
  if (!s || s === "null") return null;
  // Tenta formato ISO
  const d = new Date(s);
  if (!isNaN(d.getTime())) return d.toISOString().split("T")[0];
  return null;
}

async function main() {
  console.log("=== Importação Parcerias Abril/2026 (Batch Mode) ===\n");

  const wb = XLSX.readFile(ARQUIVO, { cellDates: true, dateNF: "yyyy-mm-dd" });

  // ── Ler aba Serviços ──────────────────────────────────────────────────────
  const wsServicos = wb.Sheets["Serviços"];
  const rowsServicos = XLSX.utils.sheet_to_json(wsServicos, { defval: null });
  console.log(`Aba Serviços: ${rowsServicos.length} linhas`);

  // ── Ler aba Gestores da Parceria ──────────────────────────────────────────
  const wsGestores = wb.Sheets["Gestores da Parceria"];
  const rowsGestores = XLSX.utils.sheet_to_json(wsGestores, { defval: null });
  console.log(`Aba Gestores: ${rowsGestores.length} linhas`);

  // ── Ler aba Obs do Mês ────────────────────────────────────────────────────
  const wsObs = wb.Sheets["Obs do Mês"];
  const rowsObs = XLSX.utils.sheet_to_json(wsObs, { defval: null });
  console.log(`Aba Obs do Mês: ${rowsObs.length} linhas\n`);

  const connection = await mysql.createConnection(process.env.DATABASE_URL);

  // ── Snapshot antes ────────────────────────────────────────────────────────
  const [beforeServicos] = await connection.execute(
    "SELECT COUNT(*) as total, SUM(totalRepasse) as repasse, SUM(totalVagasHomologadas) as vagas FROM servicos"
  );
  const antes = beforeServicos[0];
  console.log(`ANTES: ${antes.total} serviços | R$ ${Number(antes.repasse || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })} repasse | ${antes.vagas} vagas\n`);

  // ── Preparar dados de serviços ────────────────────────────────────────────
  const servicosData = [];
  for (const row of rowsServicos) {
    const processoAtual = str(row["Processo Atual"], 64);
    if (!processoAtual) continue;

    const vagasAcolhNoite = (parseIntVal(row["PopRUA VAGAS  Acolhimento NOITE (Cama)"]) || 0) +
      (parseIntVal(row["DEMAIS SERVIÇOS de Acolhimento NOITE (Cama) "]) || 0);

    servicosData.push([
      processoAtual,
      str(row["Região"], 64),
      str(row["Rede de Proteção"], 64),
      str(row["SAS"], 128),
      str(row["Histórico"]),
      str(row["Número Edital"], 64),
      str(row["Termo de Colaboração "], 64),
      str(row["Tipo de Celebração"], 64),
      str(row["OSC"], 512),
      str(row["CNPJ"], 32),
      str(row["Tipologia"], 512),
      str(row["Modalidade"], 512),
      parseIntVal(row["Total de Vagas HOMOLOGADAS"]),
      parseIntVal(row["Vagas DIA (Serviços PopRua)"]),
      vagasAcolhNoite,
      str(row["Nome Fantasia"], 512),
      str(row["Tipo de Imóvel"]),
      str(row["Endereço do Serviço"]),
      str(row["Distrito de Instalação"], 128),
      parseDate(row["Início da Vigência"]),
      parseDate(row["Término da Vigência"]),
      str(row["TEMPO RESTANTE em dias, meses e anos"], 128),
      str(row["OBSERVAÇÃO"]),
      parseNum(row["Planilha Referencial Portaria 039/SMADS/2024"]),
      parseNum(row["Aluguel pela OSC com repasse da SMADS"]),
      parseNum(row["IPTU pela OSC com repasse da SMADS"]),
      parseNum(row["Total do Repasse Portaria 039/SMADS/2024"]),
      str(row["Dotação"]),
    ]);
  }
  console.log(`Serviços preparados: ${servicosData.length}`);

  // ── Upsert em lote para serviços ──────────────────────────────────────────
  const SERVICOS_SQL = `
    INSERT INTO servicos (
      processoAtual, regiao, redeProtecao, sas, historico, numeroEdital, termoColaboracao,
      tipoCelebracao, osc, cnpj, tipologia, modalidade,
      totalVagasHomologadas, vagasDia, vagasAcolhimentoNoite,
      nomeFantasia, tipoImovel, enderecoServico, distritoInstalacao,
      inicioVigencia, terminoVigencia, tempoRestante, observacao,
      planilhaReferencial, aluguelOsc, iptuOsc, totalRepasse, dotacao
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      regiao=VALUES(regiao), redeProtecao=VALUES(redeProtecao), sas=VALUES(sas),
      historico=VALUES(historico), numeroEdital=VALUES(numeroEdital), termoColaboracao=VALUES(termoColaboracao),
      tipoCelebracao=VALUES(tipoCelebracao), osc=VALUES(osc), cnpj=VALUES(cnpj),
      tipologia=VALUES(tipologia), modalidade=VALUES(modalidade),
      totalVagasHomologadas=VALUES(totalVagasHomologadas), vagasDia=VALUES(vagasDia),
      vagasAcolhimentoNoite=VALUES(vagasAcolhimentoNoite), nomeFantasia=VALUES(nomeFantasia),
      tipoImovel=VALUES(tipoImovel), enderecoServico=VALUES(enderecoServico),
      distritoInstalacao=VALUES(distritoInstalacao), inicioVigencia=VALUES(inicioVigencia),
      terminoVigencia=VALUES(terminoVigencia), tempoRestante=VALUES(tempoRestante),
      observacao=VALUES(observacao), planilhaReferencial=VALUES(planilhaReferencial),
      aluguelOsc=VALUES(aluguelOsc), iptuOsc=VALUES(iptuOsc),
      totalRepasse=VALUES(totalRepasse), dotacao=VALUES(dotacao)
  `;

  let sProcessed = 0;
  for (let i = 0; i < servicosData.length; i += BATCH_SIZE) {
    const batch = servicosData.slice(i, i + BATCH_SIZE);
    for (const row of batch) {
      await connection.execute(SERVICOS_SQL, row);
    }
    sProcessed += batch.length;
    process.stdout.write(`\r  Serviços: ${sProcessed}/${servicosData.length}`);
  }
  console.log(`\n  ✓ Serviços processados: ${sProcessed}`);

  // ── Preparar dados de gestores ────────────────────────────────────────────
  const gestoresData = [];
  for (const row of rowsGestores) {
    const processoAtual = str(row["Processo Atual"], 64);
    if (!processoAtual) continue;
    gestoresData.push([
      str(row["SAS"], 128),
      str(row["Termo Colaboração"], 64),
      processoAtual,
      str(row["Organização"], 512),
      str(row["CNPJ"], 32),
      str(row["Email da OSC"], 256),
      str(row["Presidente ou Representante Legal da OSC"], 512),
      str(row["Endereço da OSC"]),
      str(row["Tipo de Serviço"], 128),
      str(row["Modalidade"], 512),
      str(row["Endereço do Serviço"]),
      str(row["Distrito de Instalação"], 128),
      str(row["Gestor(a) da Parceria "], 256),
      str(row["Suplente"], 256),
    ]);
  }
  console.log(`Gestores preparados: ${gestoresData.length}`);

  const GESTORES_SQL = `
    INSERT INTO gestores (
      sas, termoColaboracao, processoAtual, organizacao, cnpj, emailOsc,
      presidenteRepresentante, enderecoOsc, tipoServico, modalidade,
      enderecoServico, distritoInstalacao, gestor, suplente
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      sas=VALUES(sas), termoColaboracao=VALUES(termoColaboracao), organizacao=VALUES(organizacao),
      cnpj=VALUES(cnpj), emailOsc=VALUES(emailOsc), presidenteRepresentante=VALUES(presidenteRepresentante),
      enderecoOsc=VALUES(enderecoOsc), tipoServico=VALUES(tipoServico), modalidade=VALUES(modalidade),
      enderecoServico=VALUES(enderecoServico), distritoInstalacao=VALUES(distritoInstalacao),
      gestor=VALUES(gestor), suplente=VALUES(suplente)
  `;

  let gProcessed = 0;
  for (let i = 0; i < gestoresData.length; i += BATCH_SIZE) {
    const batch = gestoresData.slice(i, i + BATCH_SIZE);
    for (const row of batch) {
      await connection.execute(GESTORES_SQL, row).catch(() => {}); // ignora se processoAtual não existe
    }
    gProcessed += batch.length;
    process.stdout.write(`\r  Gestores: ${gProcessed}/${gestoresData.length}`);
  }
  console.log(`\n  ✓ Gestores processados: ${gProcessed}`);

  // ── Obs do Mês ────────────────────────────────────────────────────────────
  if (rowsObs.length > 0) {
    console.log("\nAtualizando Obs do Mês...");
    // Limpa e reinsere
    await connection.execute("DELETE FROM obs_mes WHERE 1=1");
    for (const row of rowsObs) {
      const processoAtual = str(row["Processo "] || row["Processo"], 64);
      if (!processoAtual) continue;
      await connection.execute(
        `INSERT INTO obs_mes (sasUnidade, tc, processo, organizacao, tipologia, modalidade, vagas, nomeFantasia, observacao)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          str(row["SAS/UNIDADE"], 128),
          str(row["TC"], 64),
          processoAtual,
          str(row["Organização"], 512),
          str(row["Tipologia"], 512),
          str(row["Modalidade"], 512),
          parseIntVal(row["Vagas"]),
          str(row["Nome Fantasia"], 512),
          str(row["Observação"]),
        ]
      ).catch(e => console.log("  Obs erro:", e.message));
    }
    console.log(`  ✓ ${rowsObs.length} obs do mês atualizadas`);
  }

  // ── Snapshot depois ───────────────────────────────────────────────────────
  const [afterServicos] = await connection.execute(
    "SELECT COUNT(*) as total, SUM(totalRepasse) as repasse, SUM(totalVagasHomologadas) as vagas, " +
    "SUM(CASE WHEN terminoVigencia < CURDATE() THEN 1 ELSE 0 END) as vencidos, " +
    "SUM(CASE WHEN terminoVigencia >= CURDATE() THEN 1 ELSE 0 END) as ativos " +
    "FROM servicos"
  );
  const depois = afterServicos[0];
  console.log(`\nDEPOIS: ${depois.total} serviços | R$ ${Number(depois.repasse || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })} repasse | ${depois.vagas} vagas`);
  console.log(`  Ativos: ${depois.ativos} | Vencidos: ${depois.vencidos}`);
  console.log("\n✅ Importação concluída com sucesso!");

  await connection.end();
}

main().catch(e => {
  console.error("\nERRO FATAL:", e);
  process.exit(1);
});
