import { createConnection } from "mysql2/promise";
import { readFileSync } from "fs";
import dotenv from "dotenv";
dotenv.config();

const data = JSON.parse(readFileSync("/home/ubuntu/contratos_corrigidos.json", "utf-8"));

const conn = await createConnection(process.env.DATABASE_URL);

// Limpar tabela
await conn.execute("DELETE FROM contratos");
console.log("Tabela contratos limpa.");

// Inserir registros corrigidos
let inserted = 0;
for (const r of data) {
  const parseDate = (s) => {
    if (!s || s === "None" || s === "null") return null;
    // Já está no formato YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s + " 00:00:00";
    return null;
  };

  await conn.execute(
    `INSERT INTO contratos 
      (processoSei, empresa, nomeEmpresa, cnpjEmpresa, objetoEspecifico, objetoDetalhado, 
       tipoObjeto, instrumento, modalidade, contratoOuAta, inicioContrato, terminoVigencia, 
       valor, dotacao, ano)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      r.processo || null,
      r.nome || null,           // campo empresa = nome limpo (sem CNPJ)
      r.nome || null,           // nomeEmpresa = mesmo nome limpo
      r.cnpj || null,           // cnpjEmpresa = CNPJ extraído
      r.objeto_especifico || null,
      r.objeto_detalhado || null,
      r.tipo_objeto || null,
      r.instrumento || null,
      r.modalidade || null,
      r.contrato_ata || null,
      parseDate(r.inicio),
      parseDate(r.termino),
      r.valor || null,
      r.dotacao || null,
      r.ano,
    ]
  );
  inserted++;
}

console.log(`Inseridos: ${inserted} registros`);

// Verificar as empresas problemáticas
const [rows] = await conn.execute(
  "SELECT nomeEmpresa, cnpjEmpresa, objetoEspecifico, valor FROM contratos WHERE cnpjEmpresa = '52.968.361/0001-20'"
);
console.log("\nEmpresas com CNPJ 52.968.361/0001-20 (Domínios + Planar + America Serve):");
for (const r of rows) {
  console.log(`  ${r.nomeEmpresa} | ${r.objetoEspecifico} | R$ ${r.valor?.toLocaleString('pt-BR')}`);
}

// Verificar total por ano
const [totais] = await conn.execute("SELECT ano, COUNT(*) as total FROM contratos GROUP BY ano ORDER BY ano");
console.log("\nTotal por ano:");
for (const t of totais) {
  console.log(`  ${t.ano}: ${t.total} registros`);
}

await conn.end();
