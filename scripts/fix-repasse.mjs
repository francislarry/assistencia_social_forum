import mysql from "mysql2/promise";
import { readFileSync } from "fs";
import dotenv from "dotenv";
dotenv.config();

async function main() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL);
  const data = JSON.parse(readFileSync("/home/ubuntu/upload/parcerias_data.json", "utf-8"));
  const servicos = data.servicos;

  console.log(`Atualizando ${servicos.length} registros com valores financeiros...`);

  let updated = 0;
  let errors = 0;

  for (const s of servicos) {
    if (!s.processoAtual) continue;

    const totalRepasse = typeof s.totalRepasse === "number" ? s.totalRepasse : parseFloat(s.totalRepasse) || null;
    const aluguelOsc = typeof s.aluguelOsc === "number" ? s.aluguelOsc : parseFloat(s.aluguelOsc) || null;
    const iptuOsc = typeof s.iptuOsc === "number" ? s.iptuOsc : parseFloat(s.iptuOsc) || null;
    const planilhaReferencial = typeof s.planilhaReferencial === "number" ? s.planilhaReferencial : parseFloat(s.planilhaReferencial) || null;

    try {
      const [result] = await connection.execute(
        `UPDATE servicos SET totalRepasse = ?, aluguelOsc = ?, iptuOsc = ?, planilhaReferencial = ? WHERE processoAtual = ?`,
        [totalRepasse, aluguelOsc, iptuOsc, planilhaReferencial, s.processoAtual]
      );
      if (result.affectedRows > 0) updated++;
    } catch (e) {
      errors++;
      if (errors <= 3) console.error("Erro:", e.message, "| processo:", s.processoAtual);
    }
  }

  console.log(`\nConcluído: ${updated} registros atualizados, ${errors} erros`);

  // Verificar resultado
  const [rows] = await connection.execute(
    `SELECT COUNT(*) as total, COUNT(totalRepasse) as com_repasse, SUM(totalRepasse) as soma FROM servicos`
  );
  console.log("Verificação:", JSON.stringify(rows[0]));

  // Top 5 SAS por repasse
  const [top] = await connection.execute(
    `SELECT sas, SUM(totalRepasse) as total FROM servicos GROUP BY sas ORDER BY total DESC LIMIT 5`
  );
  console.log("Top 5 SAS por repasse:");
  top.forEach(r => console.log(`  ${r.sas}: R$ ${Number(r.total).toLocaleString('pt-BR', {minimumFractionDigits: 2})}`));

  await connection.end();
}

main().catch(e => { console.error(e); process.exit(1); });
