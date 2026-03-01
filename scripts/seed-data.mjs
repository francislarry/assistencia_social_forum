import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import dotenv from "dotenv";

dotenv.config();

const __dirname = dirname(fileURLToPath(import.meta.url));

function safeDate(v) {
  if (!v) return null;
  try {
    const d = new Date(v);
    if (isNaN(d.getTime()) || d.getFullYear() < 1900) return null;
    return d;
  } catch { return null; }
}

async function main() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL);
  const db = drizzle(connection);

  const dataPath = "/home/ubuntu/upload/parcerias_data.json";
  const data = JSON.parse(readFileSync(dataPath, "utf-8"));

  console.log(`Loading ${data.servicos.length} serviços...`);

  // Clear existing data
  await connection.execute("DELETE FROM obs_mes");
  await connection.execute("DELETE FROM gestores");
  await connection.execute("DELETE FROM servicos");
  console.log("Cleared existing data");

  // Insert servicos in batches
  const BATCH = 100;
  let inserted = 0;

  for (let i = 0; i < data.servicos.length; i += BATCH) {
    const batch = data.servicos.slice(i, i + BATCH);
    const values = batch.map((s) => [
      s.regiao,
      s.redeProtecao,
      s.sas,
      s.historico,
      s.numeroEdital,
      s.termoColaboracao,
      s.tipoCelebracao ? s.tipoCelebracao.trim() : null,
      s.processoAtual,
      s.osc,
      s.cnpj,
      s.tipologia,
      s.modalidade,
      s.totalVagasHomologadas,
      s.vagasDia,
      s.vagasAcolhimentoNoite,
      s.nomeFantasia,
      s.tipoImovel,
      s.enderecoServico,
      s.distritoInstalacao,
      safeDate(s.inicioVigencia),
      safeDate(s.terminoVigencia),
      s.tempoRestante,
      s.observacao,
      s.planilhaReferencial,
      s.aluguelOsc,
      s.iptuOsc,
      s.totalRepasse,
      s.dotacao,
    ]);

    const placeholders = values.map(() => "(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").join(",");
    await connection.execute(
      `INSERT INTO servicos (regiao,redeProtecao,sas,historico,numeroEdital,termoColaboracao,tipoCelebracao,processoAtual,osc,cnpj,tipologia,modalidade,totalVagasHomologadas,vagasDia,vagasAcolhimentoNoite,nomeFantasia,tipoImovel,enderecoServico,distritoInstalacao,inicioVigencia,terminoVigencia,tempoRestante,observacao,planilhaReferencial,aluguelOsc,iptuOsc,totalRepasse,dotacao) VALUES ${placeholders}`,
      values.flat()
    );
    inserted += batch.length;
    process.stdout.write(`\rInserted ${inserted}/${data.servicos.length} serviços`);
  }
  console.log("\nServiços done.");

  // Insert gestores in batches
  console.log(`Loading ${data.gestores.length} gestores...`);
  inserted = 0;
  for (let i = 0; i < data.gestores.length; i += BATCH) {
    const batch = data.gestores.slice(i, i + BATCH);
    const values = batch.map((g) => [
      g.sas,
      g.termoColaboracao,
      g.processoAtual,
      g.organizacao,
      g.cnpj,
      g.emailOsc,
      g.representanteLegal,
      g.enderecoOsc,
      g.tipoServico,
      g.modalidade,
      g.enderecoServico,
      g.distritoInstalacao,
      g.gestorParceria,
      g.suplente,
    ]);
    const placeholders = values.map(() => "(?,?,?,?,?,?,?,?,?,?,?,?,?,?)").join(",");
    await connection.execute(
      `INSERT INTO gestores (sas,termoColaboracao,processoAtual,organizacao,cnpj,emailOsc,representanteLegal,enderecoOsc,tipoServico,modalidade,enderecoServico,distritoInstalacao,gestorParceria,suplente) VALUES ${placeholders}`,
      values.flat()
    );
    inserted += batch.length;
    process.stdout.write(`\rInserted ${inserted}/${data.gestores.length} gestores`);
  }
  console.log("\nGestores done.");

  // Insert obs_mes
  console.log(`Loading ${data.obs.length} observações...`);
  for (const o of data.obs) {
    await connection.execute(
      `INSERT INTO obs_mes (sasUnidade,tc,processo,organizacao,tipologia,modalidade,vagas,nomeFantasia,vigenciaInicio,vigenciaFim,observacao) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [
        o.sasUnidade, o.tc, o.processo, o.organizacao, o.tipologia, o.modalidade,
        o.vagas, o.nomeFantasia,
        safeDate(o.vigenciaInicio),
        safeDate(o.vigenciaFim),
        o.observacao,
      ]
    );
  }
  console.log("Obs done.");

  await connection.end();
  console.log("✅ Seed complete!");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
