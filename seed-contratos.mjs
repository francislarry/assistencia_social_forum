import { createConnection } from 'mysql2/promise';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import dotenv from 'dotenv';

// Load env
dotenv.config({ path: '.env' });

const contratos = JSON.parse(readFileSync('/home/ubuntu/contratos_seed.json', 'utf-8'));

const conn = await createConnection(process.env.DATABASE_URL);

// Clear existing contratos
await conn.execute('DELETE FROM contratos');
console.log('Tabela limpa.');

let inserted = 0;
let errors = 0;

for (const c of contratos) {
  try {
    await conn.execute(
      `INSERT INTO contratos 
        (processoSei, empresa, objetoEspecifico, objetoDetalhado, tipoObjeto, instrumento, modalidade, contratoOuAta, inicioContrato, terminoVigencia, valor, dotacao, ano)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        c.processoSei || null,
        c.empresa || null,
        c.objetoEspecifico || null,
        c.objetoDetalhado || null,
        c.tipoObjeto || null,
        c.instrumento || null,
        c.modalidade || null,
        c.contratoOuAta || 'CONTRATO',
        c.inicioContrato || null,
        c.terminoVigencia || null,
        c.valor || null,
        c.dotacao || null,
        c.ano || null,
      ]
    );
    inserted++;
  } catch (e) {
    console.error(`Erro ao inserir: ${c.processoSei} - ${e.message}`);
    errors++;
  }
}

console.log(`Inseridos: ${inserted} | Erros: ${errors}`);
await conn.end();
