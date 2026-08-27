import fs from "node:fs";
import path from "node:path";
import mysql from "mysql2/promise";
import XLSXmod from "xlsx";

const XLSX = XLSXmod.default || XLSXmod;
const arquivo = process.argv[2] ?? "/home/ubuntu/upload/07_ResumodasParcerias_Julho_2026v2.xlsx";
const destino = "/home/ubuntu/auditoria_julho/abas_complementares_julho.json";

function texto(valor) {
  if (valor === null || valor === undefined) return null;
  const resultado = String(valor).trim();
  return resultado || null;
}

function normalizar(valor) {
  return texto(valor)
    ?.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .toLowerCase() ?? null;
}

function obter(linha, cabecalhos, alternativas) {
  for (const alternativa of alternativas) {
    const indice = cabecalhos.findIndex((cabecalho) => (cabecalho ?? "").includes(alternativa));
    if (indice >= 0) return linha[indice] ?? null;
  }
  return null;
}

function linhasDaAba(workbook, nome) {
  const aba = workbook.Sheets[nome];
  if (!aba) throw new Error(`Aba não encontrada: ${nome}`);
  const matriz = XLSX.utils.sheet_to_json(aba, { header: 1, raw: true, defval: null });
  const cabecalhos = (matriz[0] ?? []).map(normalizar);
  return { cabecalhos, linhas: matriz.slice(1).filter((linha) => linha.some((valor) => texto(valor))) };
}

function resumoChaves(registros, chave) {
  const mapa = new Map();
  for (const registro of registros) {
    const valor = texto(registro[chave]);
    if (valor) mapa.set(valor, (mapa.get(valor) ?? 0) + 1);
  }
  const duplicados = [...mapa.entries()].filter(([, total]) => total > 1).map(([valor, total]) => ({ valor, total }));
  return { preenchidas: registros.filter((registro) => texto(registro[chave])).length, distintas: mapa.size, sem_chave: registros.filter((registro) => !texto(registro[chave])).length, duplicadas: duplicados.length, amostra_duplicadas: duplicados.slice(0, 20) };
}

function diferencasPorCampo(fonte, banco, campos) {
  const porCampo = Object.fromEntries(campos.map((campo) => [campo, 0]));
  let registrosComDiferenca = 0;
  for (const registroFonte of fonte) {
    const registroBanco = banco.get(texto(registroFonte.processo));
    if (!registroBanco) continue;
    let temDiferenca = false;
    for (const campo of campos) {
      if (normalizar(registroFonte[campo]) !== normalizar(registroBanco[campo])) {
        porCampo[campo] += 1;
        temDiferenca = true;
      }
    }
    if (temDiferenca) registrosComDiferenca += 1;
  }
  return { registros_com_diferenca: registrosComDiferenca, por_campo: porCampo };
}

function amostraProcessos(registros, campo) {
  return registros.slice(0, 25).map((registro) => ({ processo: texto(registro[campo]), sas: texto(registro.sas), organizacao: texto(registro.organizacao) ?? texto(registro.osc), tipologia: texto(registro.tipologia) }));
}

if (!fs.existsSync(arquivo)) throw new Error(`Arquivo não encontrado: ${arquivo}`);
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL não disponível.");

const workbook = XLSX.readFile(arquivo, { cellDates: true });
const gestoresAba = linhasDaAba(workbook, "Gestores da Parceria");
const obsAba = linhasDaAba(workbook, "Obs do Mês");
const gestoresFonte = gestoresAba.linhas.map((linha) => ({
  processo: texto(obter(linha, gestoresAba.cabecalhos, ["processo atual", "processo"])),
  sas: texto(obter(linha, gestoresAba.cabecalhos, ["sas"])),
  termoColaboracao: texto(obter(linha, gestoresAba.cabecalhos, ["termo colaboracao"])),
  organizacao: texto(obter(linha, gestoresAba.cabecalhos, ["organizacao"])),
  cnpj: texto(obter(linha, gestoresAba.cabecalhos, ["cnpj"])),
  emailOsc: texto(obter(linha, gestoresAba.cabecalhos, ["email da osc"])),
  representanteLegal: texto(obter(linha, gestoresAba.cabecalhos, ["presidente ou representante legal"])),
  enderecoOsc: texto(obter(linha, gestoresAba.cabecalhos, ["endereco da osc"])),
  tipoServico: texto(obter(linha, gestoresAba.cabecalhos, ["tipo de servico"])),
  modalidade: texto(obter(linha, gestoresAba.cabecalhos, ["modalidade"])),
  enderecoServico: texto(obter(linha, gestoresAba.cabecalhos, ["endereco do servico"])),
  distritoInstalacao: texto(obter(linha, gestoresAba.cabecalhos, ["distrito"])),
  gestorParceria: texto(obter(linha, gestoresAba.cabecalhos, ["gestor(a) da parceria"])),
  suplente: texto(obter(linha, gestoresAba.cabecalhos, ["suplente"])),
}));
const obsFonte = obsAba.linhas.map((linha) => ({
  processo: texto(obter(linha, obsAba.cabecalhos, ["processo"])),
  sas: texto(obter(linha, obsAba.cabecalhos, ["sas/unidade", "sas"])),
  tc: texto(obter(linha, obsAba.cabecalhos, ["tc"])),
  organizacao: texto(obter(linha, obsAba.cabecalhos, ["organizacao"])),
  tipologia: texto(obter(linha, obsAba.cabecalhos, ["tipologia"])),
  modalidade: texto(obter(linha, obsAba.cabecalhos, ["modalidade"])),
  vagas: texto(obter(linha, obsAba.cabecalhos, ["vagas"])),
  nomeFantasia: texto(obter(linha, obsAba.cabecalhos, ["nome fantasia"])),
  observacao: texto(obter(linha, obsAba.cabecalhos, ["observacao"])),
}));

const conexao = await mysql.createConnection(process.env.DATABASE_URL);
const [gestoresBanco] = await conexao.query("SELECT sas, termoColaboracao, processoAtual AS processo, organizacao, cnpj, emailOsc, representanteLegal, enderecoOsc, tipoServico, modalidade, enderecoServico, distritoInstalacao, gestorParceria, suplente FROM gestores");
const [obsBanco] = await conexao.query("SELECT sasUnidade AS sas, tc, processo, organizacao, tipologia, modalidade, vagas, nomeFantasia, observacao FROM obs_mes");
await conexao.end();

const gestoresBancoPorProcesso = new Map(gestoresBanco.filter((registro) => texto(registro.processo)).map((registro) => [texto(registro.processo), registro]));
const obsBancoPorProcesso = new Map(obsBanco.filter((registro) => texto(registro.processo)).map((registro) => [texto(registro.processo), registro]));
const gestoresSomenteFonte = gestoresFonte.filter((registro) => !gestoresBancoPorProcesso.has(texto(registro.processo)));
const gestoresSomenteBanco = gestoresBanco.filter((registro) => !new Set(gestoresFonte.map((item) => texto(item.processo))).has(texto(registro.processo)));
const obsSomenteFonte = obsFonte.filter((registro) => !obsBancoPorProcesso.has(texto(registro.processo)));
const obsSomenteBanco = obsBanco.filter((registro) => !new Set(obsFonte.map((item) => texto(item.processo))).has(texto(registro.processo)));

const resultado = {
  arquivo: path.basename(arquivo),
  abas: {
    gestores: { presente: true, linhas: gestoresFonte.length, colunas: gestoresAba.cabecalhos.filter(Boolean) },
    observacoes: { presente: true, linhas: obsFonte.length, colunas: obsAba.cabecalhos.filter(Boolean) },
    derivadas: ["Por SAS", "Por Proteção", "Serviços Região Central", "Base Região Central OCULTAR", "PopRUA Serv e Acolhimento CAMA", "Demais Serv Acolhimento CAMA", "Organizações"].map((nome) => ({ nome, presente: Boolean(workbook.Sheets[nome]), finalidade: "aba de consolidação analítica; não deve gerar inserções diretas na base" })),
  },
  gestores: {
    fonte: resumoChaves(gestoresFonte, "processo"),
    banco: resumoChaves(gestoresBanco, "processo"),
    correspondentes: gestoresFonte.filter((registro) => gestoresBancoPorProcesso.has(texto(registro.processo))).length,
    somente_fonte: gestoresSomenteFonte.length,
    somente_banco: gestoresSomenteBanco.length,
    amostra_somente_fonte: amostraProcessos(gestoresSomenteFonte, "processo"),
    amostra_somente_banco: amostraProcessos(gestoresSomenteBanco, "processo"),
    divergencias: diferencasPorCampo(gestoresFonte, gestoresBancoPorProcesso, ["sas", "termoColaboracao", "organizacao", "cnpj", "emailOsc", "representanteLegal", "enderecoOsc", "tipoServico", "modalidade", "enderecoServico", "distritoInstalacao", "gestorParceria", "suplente"]),
    enderecos_fonte_preenchidos: gestoresFonte.filter((registro) => texto(registro.enderecoServico)).length,
    enderecos_banco_preenchidos: gestoresBanco.filter((registro) => texto(registro.enderecoServico)).length,
  },
  observacoes: {
    fonte: resumoChaves(obsFonte, "processo"),
    banco: resumoChaves(obsBanco, "processo"),
    correspondentes: obsFonte.filter((registro) => obsBancoPorProcesso.has(texto(registro.processo))).length,
    somente_fonte: obsSomenteFonte.length,
    somente_banco: obsSomenteBanco.length,
    amostra_somente_fonte: amostraProcessos(obsSomenteFonte, "processo"),
    amostra_somente_banco: amostraProcessos(obsSomenteBanco, "processo"),
    divergencias: diferencasPorCampo(obsFonte, obsBancoPorProcesso, ["sas", "tc", "organizacao", "tipologia", "modalidade", "vagas", "nomeFantasia", "observacao"]),
  },
};

fs.mkdirSync(path.dirname(destino), { recursive: true });
fs.writeFileSync(destino, JSON.stringify(resultado, null, 2));
console.log(JSON.stringify(resultado, null, 2));
process.exit(0);
