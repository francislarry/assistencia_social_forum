import fs from "node:fs";
import mysql from "mysql2/promise";
import XLSXmod from "xlsx";

const XLSX = XLSXmod.default || XLSXmod;
const arquivo = process.argv[2] ?? "/home/ubuntu/upload/07_ResumodasParcerias_Julho_2026v2.xlsx";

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
    .toLowerCase() ?? "";
}

function numero(valor) {
  if (valor === null || valor === undefined || valor === "") return null;
  if (typeof valor === "number") return Number.isFinite(valor) ? valor : null;
  const limpo = String(valor).trim().replace(/R\$/gi, "").replace(/\s/g, "")
    .replace(/\.(?=\d{3}(?:\D|$))/g, "").replace(",", ".").replace(/[^0-9.-]/g, "");
  const convertido = Number(limpo);
  return Number.isFinite(convertido) ? convertido : null;
}

function data(valor) {
  if (!valor) return null;
  if (valor instanceof Date && !Number.isNaN(valor.getTime())) return valor;
  if (typeof valor === "number") return new Date((valor - 25569) * 86400 * 1000);
  const br = String(valor).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (br) return new Date(Number(br[3]), Number(br[2]) - 1, Number(br[1]));
  const convertido = new Date(String(valor));
  return Number.isNaN(convertido.getTime()) ? null : convertido;
}

function valorDaColuna(linha, cabecalhos, alternativas) {
  for (const alternativa of alternativas) {
    const indice = cabecalhos.findIndex((cabecalho) => cabecalho.includes(alternativa));
    if (indice >= 0) return linha[indice] ?? null;
  }
  return null;
}

function mapearServicos(workbook) {
  const aba = workbook.Sheets["Serviços"] ?? workbook.Sheets[workbook.SheetNames[0]];
  const linhas = XLSX.utils.sheet_to_json(aba, { header: 1, raw: true, defval: null });
  const cabecalhos = (linhas[0] ?? []).map(normalizar);
  return linhas.slice(1).filter((linha) => linha.some((celula) => texto(celula))).map((linha) => {
    const get = (alternativas) => valorDaColuna(linha, cabecalhos, alternativas);
    const vagasPopRua = numero(get(["poprua vagas acolhimento noite", "vagas acolhimento"]));
    const vagasDemais = numero(get(["demais servicos de acolhimento noite"]));
    return {
      regiao: texto(get(["regiao"])), redeProtecao: texto(get(["rede de protecao", "rede"])), sas: texto(get(["sas"])),
      historico: texto(get(["historico"])), numeroEdital: texto(get(["numero edital", "nº do edital", "no do edital", "edital"])),
      termoColaboracao: texto(get(["termo de colaboracao", "tc - termo", "termo"])), tipoCelebracao: texto(get(["tipo de celebracao", "celebracao"])),
      processoAtual: texto(get(["processo atual", "nº do processo", "no do processo", "processo"])), osc: texto(get(["osc"])),
      cnpj: texto(get(["cnpj"])), tipologia: texto(get(["tipologia"])), modalidade: texto(get(["modalidade"])),
      totalVagasHomologadas: numero(get(["total de vagas", "vagas homologadas", "total vagas"])), vagasDia: numero(get(["vagas dia"])),
      vagasAcolhimentoNoite: vagasPopRua === null && vagasDemais === null ? null : (vagasPopRua ?? 0) + (vagasDemais ?? 0),
      nomeFantasia: texto(get(["nome fantasia"])), tipoImovel: texto(get(["tipo de imovel", "imovel"])),
      enderecoServico: texto(get(["endereco do servico", "endereco"])), distritoInstalacao: texto(get(["distrito"])),
      inicioVigencia: data(get(["inicio da vigencia", "inicio"])), terminoVigencia: data(get(["termino da vigencia", "termino"])),
      tempoRestante: texto(get(["tempo restante"])), observacao: texto(get(["observacao"])),
      planilhaReferencial: numero(get(["planilha referencial"])), aluguelOsc: numero(get(["aluguel"])), iptuOsc: numero(get(["iptu"])),
      totalRepasse: numero(get(["valor do repasse mensal", "total do repasse", "total repasse", "repasse mensal", "repasse"])),
      dotacao: texto(get(["dotacao"])),
    };
  }).filter((registro) => registro.processoAtual);
}

function mapearGestores(workbook) {
  const aba = workbook.Sheets["Gestores da Parceria"];
  if (!aba) return [];
  const linhas = XLSX.utils.sheet_to_json(aba, { header: 1, raw: true, defval: null });
  const cabecalhos = (linhas[0] ?? []).map(normalizar);
  return linhas.slice(1).filter((linha) => linha.some((celula) => texto(celula))).map((linha) => {
    const get = (alternativas) => valorDaColuna(linha, cabecalhos, alternativas);
    return {
      sas: texto(get(["sas"])), termoColaboracao: texto(get(["termo colaboracao"])), processoAtual: texto(get(["processo atual", "processo"])),
      organizacao: texto(get(["organizacao"])), cnpj: texto(get(["cnpj"])), emailOsc: texto(get(["email da osc"])),
      representanteLegal: texto(get(["presidente ou representante legal"])), enderecoOsc: texto(get(["endereco da osc"])),
      tipoServico: texto(get(["tipo de servico"])), modalidade: texto(get(["modalidade"])), enderecoServico: texto(get(["endereco do servico"])),
      distritoInstalacao: texto(get(["distrito"])), gestorParceria: texto(get(["gestor(a) da parceria"])), suplente: texto(get(["suplente"])),
    };
  }).filter((registro) => registro.processoAtual);
}

function mapearObservacoes(workbook) {
  const aba = workbook.Sheets["Obs do Mês"];
  if (!aba) return null;
  const linhas = XLSX.utils.sheet_to_json(aba, { header: 1, raw: true, defval: null });
  const cabecalhos = (linhas[0] ?? []).map(normalizar);
  return linhas.slice(1).filter((linha) => linha.some((celula) => texto(celula))).map((linha) => {
    const get = (alternativas) => valorDaColuna(linha, cabecalhos, alternativas);
    return [texto(get(["sas/unidade", "sas"])), texto(get(["tc"])), texto(get(["processo"])), texto(get(["organizacao"])), texto(get(["tipologia"])), texto(get(["modalidade"])), numero(get(["vagas"])), texto(get(["nome fantasia"])), texto(get(["observacao"]))];
  }).filter((registro) => registro[2]);
}

if (!fs.existsSync(arquivo)) throw new Error(`Arquivo não encontrado: ${arquivo}`);
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL não disponível.");

const workbook = XLSX.readFile(arquivo, { cellDates: true });
const servicos = mapearServicos(workbook);
const gestores = mapearGestores(workbook);
const observacoes = mapearObservacoes(workbook);
if (servicos.length !== 1386) throw new Error(`Validação interrompida: esperados 1386 serviços, encontrados ${servicos.length}.`);

const conexao = await mysql.createConnection(process.env.DATABASE_URL);
try {
  await conexao.beginTransaction();
  const [baseAntes] = await conexao.query("SELECT * FROM servicos");
  const [[totaisAntes]] = await conexao.query("SELECT COUNT(*) AS servicos, COALESCE(SUM(totalVagasHomologadas), 0) AS vagas, COALESCE(SUM(totalRepasse), 0) AS repasse FROM servicos WHERE emListaAtual = true AND (terminoVigencia IS NULL OR terminoVigencia >= CURDATE())");
  const [historico] = await conexao.execute(
    "INSERT INTO importacao_historico (tipo, mesReferencia, nomeArquivo, totalRegistros, repasseAntes, vagasAntes, servicosAntes, importadoPor) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    ["servicos", "2026-07", "07_ResumodasParcerias_Julho_2026v2.xlsx — restauração auditada", servicos.length, totaisAntes.repasse, totaisAntes.vagas, totaisAntes.servicos, "Auditoria FAS-SP"]
  );
  const historicoId = historico.insertId;
  const [snapshot] = await conexao.execute("INSERT INTO importacao_snapshot (historicoId, dados) VALUES (?, ?)", [historicoId, JSON.stringify(baseAntes)]);
  await conexao.execute("UPDATE importacao_historico SET snapshotId = ? WHERE id = ?", [snapshot.insertId, historicoId]);

  const atualizarServico = `UPDATE servicos SET
    regiao = COALESCE(?, regiao), redeProtecao = COALESCE(?, redeProtecao), sas = COALESCE(?, sas), historico = COALESCE(?, historico), numeroEdital = COALESCE(?, numeroEdital), termoColaboracao = COALESCE(?, termoColaboracao), tipoCelebracao = COALESCE(?, tipoCelebracao), osc = COALESCE(?, osc), cnpj = COALESCE(?, cnpj), tipologia = COALESCE(?, tipologia), modalidade = COALESCE(?, modalidade), totalVagasHomologadas = COALESCE(?, totalVagasHomologadas), vagasDia = COALESCE(?, vagasDia), vagasAcolhimentoNoite = COALESCE(?, vagasAcolhimentoNoite), nomeFantasia = COALESCE(?, nomeFantasia), tipoImovel = COALESCE(?, tipoImovel), enderecoServico = COALESCE(?, enderecoServico), distritoInstalacao = COALESCE(?, distritoInstalacao), inicioVigencia = COALESCE(?, inicioVigencia), terminoVigencia = COALESCE(?, terminoVigencia), tempoRestante = COALESCE(?, tempoRestante), observacao = COALESCE(?, observacao), planilhaReferencial = COALESCE(?, planilhaReferencial), aluguelOsc = COALESCE(?, aluguelOsc), iptuOsc = COALESCE(?, iptuOsc), totalRepasse = COALESCE(?, totalRepasse), dotacao = COALESCE(?, dotacao), emListaAtual = true WHERE processoAtual = ?`;
  let atualizados = 0;
  for (const s of servicos) {
    const valores = [s.regiao, s.redeProtecao, s.sas, s.historico, s.numeroEdital, s.termoColaboracao, s.tipoCelebracao, s.osc, s.cnpj, s.tipologia, s.modalidade, s.totalVagasHomologadas, s.vagasDia, s.vagasAcolhimentoNoite, s.nomeFantasia, s.tipoImovel, s.enderecoServico, s.distritoInstalacao, s.inicioVigencia, s.terminoVigencia, s.tempoRestante, s.observacao, s.planilhaReferencial, s.aluguelOsc, s.iptuOsc, s.totalRepasse, s.dotacao, s.processoAtual];
    const [resultado] = await conexao.execute(atualizarServico, valores);
    atualizados += resultado.affectedRows;
  }
  const processos = servicos.map((s) => s.processoAtual);
  const [arquivamento] = await conexao.query("UPDATE servicos SET emListaAtual = false WHERE emListaAtual = true AND processoAtual NOT IN (?)", [processos]);

  const [gestoresExistentes] = await conexao.query("SELECT id, processoAtual, enderecoOsc, enderecoServico, distritoInstalacao FROM gestores");
  const gestoresPorProcesso = new Map(gestoresExistentes.map((g) => [g.processoAtual, g]));
  let gestoresInseridos = 0;
  let gestoresAtualizados = 0;
  for (const g of gestores) {
    const existente = gestoresPorProcesso.get(g.processoAtual);
    if (existente) {
      const [resultado] = await conexao.execute(`UPDATE gestores SET sas=?, termoColaboracao=?, organizacao=?, cnpj=?, emailOsc=?, representanteLegal=?, enderecoOsc=?, tipoServico=?, modalidade=?, enderecoServico=?, distritoInstalacao=?, gestorParceria=?, suplente=? WHERE id=?`, [g.sas, g.termoColaboracao, g.organizacao, g.cnpj, g.emailOsc, g.representanteLegal, g.enderecoOsc ?? existente.enderecoOsc, g.tipoServico, g.modalidade, g.enderecoServico ?? existente.enderecoServico, g.distritoInstalacao ?? existente.distritoInstalacao, g.gestorParceria, g.suplente, existente.id]);
      gestoresAtualizados += resultado.affectedRows;
    } else {
      await conexao.execute(`INSERT INTO gestores (sas, termoColaboracao, processoAtual, organizacao, cnpj, emailOsc, representanteLegal, enderecoOsc, tipoServico, modalidade, enderecoServico, distritoInstalacao, gestorParceria, suplente) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [g.sas, g.termoColaboracao, g.processoAtual, g.organizacao, g.cnpj, g.emailOsc, g.representanteLegal, g.enderecoOsc, g.tipoServico, g.modalidade, g.enderecoServico, g.distritoInstalacao, g.gestorParceria, g.suplente]);
      gestoresInseridos++;
    }
  }

  if (observacoes !== null) {
    await conexao.execute("DELETE FROM obs_mes");
    for (const o of observacoes) {
      await conexao.execute("INSERT INTO obs_mes (sasUnidade, tc, processo, organizacao, tipologia, modalidade, vagas, nomeFantasia, observacao) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", o);
    }
  }

  const [[totaisDepois]] = await conexao.query("SELECT COUNT(*) AS servicos, COALESCE(SUM(totalVagasHomologadas), 0) AS vagas, COALESCE(SUM(totalRepasse), 0) AS repasse FROM servicos WHERE emListaAtual = true AND (terminoVigencia IS NULL OR terminoVigencia >= CURDATE())");
  await conexao.execute("UPDATE importacao_historico SET inseridos=?, atualizados=?, removidos=?, repasseDepois=?, vagasDepois=?, servicosDepois=? WHERE id=?", [0, atualizados, arquivamento.affectedRows, totaisDepois.repasse, totaisDepois.vagas, totaisDepois.servicos, historicoId]);
  await conexao.commit();
  console.log(JSON.stringify({ historicoId, snapshotId: snapshot.insertId, servicos_atualizados: atualizados, historicos_mantidos: arquivamento.affectedRows, gestores_inseridos: gestoresInseridos, gestores_atualizados: gestoresAtualizados, observacoes_substituidas: observacoes?.length ?? 0, antes: totaisAntes, depois: totaisDepois }, null, 2));
} catch (erro) {
  await conexao.rollback();
  throw erro;
} finally {
  await conexao.end();
}
