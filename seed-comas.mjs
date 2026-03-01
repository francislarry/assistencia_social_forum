import { createConnection } from "mysql2/promise";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import * as dotenv from "dotenv";

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, ".env") });

const records = JSON.parse(readFileSync(join(__dirname, "comas_seed.json"), "utf-8"));

const conn = await createConnection(process.env.DATABASE_URL);

let inserted = 0;
let updated = 0;
let errors = 0;

for (const r of records) {
  try {
    const [existing] = await conn.execute(
      "SELECT id FROM inscricoes_comas WHERE inscricao = ?",
      [r.inscricao]
    );
    
    if (existing.length > 0) {
      await conn.execute(
        `UPDATE inscricoes_comas SET
          tipoInscricao=?, status=?, nome=?, cnpj=?, cnpjFilial=?,
          descricao=?, sas=?, resolucaoInscricao=?, resolucaoAlteracao=?,
          resolucaoManutencoes=?, statusManutencao=?, proximaManutencao=?,
          historicoEntrega=?, enderecoSede=?, enderecoFilial=?, email=?,
          updatedAt=NOW()
        WHERE inscricao=?`,
        [
          r.tipoInscricao, r.status, r.nome, r.cnpj, r.cnpjFilial,
          r.descricao, r.sas, r.resolucaoInscricao, r.resolucaoAlteracao,
          r.resolucaoManutencoes, r.statusManutencao, r.proximaManutencao,
          r.historicoEntrega, r.enderecoSede, r.enderecoFilial, r.email,
          r.inscricao
        ]
      );
      updated++;
    } else {
      await conn.execute(
        `INSERT INTO inscricoes_comas
          (inscricao, tipoInscricao, status, nome, cnpj, cnpjFilial,
           descricao, sas, resolucaoInscricao, resolucaoAlteracao,
           resolucaoManutencoes, statusManutencao, proximaManutencao,
           historicoEntrega, enderecoSede, enderecoFilial, email)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [
          r.inscricao, r.tipoInscricao, r.status, r.nome, r.cnpj, r.cnpjFilial,
          r.descricao, r.sas, r.resolucaoInscricao, r.resolucaoAlteracao,
          r.resolucaoManutencoes, r.statusManutencao, r.proximaManutencao,
          r.historicoEntrega, r.enderecoSede, r.enderecoFilial, r.email
        ]
      );
      inserted++;
    }
  } catch (e) {
    console.error(`Erro no registro ${r.inscricao}:`, e.message);
    errors++;
  }
}

await conn.end();
console.log(`Seed COMAS concluído: ${inserted} inseridos, ${updated} atualizados, ${errors} erros`);
