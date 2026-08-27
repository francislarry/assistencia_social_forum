import fs from "node:fs";
import path from "node:path";
import mysql from "mysql2/promise";
import XLSXmod from "xlsx";

const XLSX = XLSXmod.default || XLSXmod;
const arquivo = process.argv[2] ?? "/home/ubuntu/upload/07_ResumodasParcerias_Julho_2026v2.xlsx";
const destino = "/home/ubuntu/auditoria_julho/comparativo_julho_base.json";
const agora = new Date();

function progresso(mensagem) {
  console.error(`[auditoria] ${mensagem}`);
}

function texto(valor) {
  if (valor === null || valor === undefined) return null;
  const resultado = String(valor).trim();
  return resultado || null;
}

function normalizarTexto(valor) {
  return texto(valor)
    ?.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .toLowerCase() ?? null;
}

function numeroRobusto(valor) {
  if (valor === null || valor === undefined || valor === "") return null;
  if (typeof valor === "number") return Number.isFinite(valor) ? valor : null;
  const semFormato = String(valor)
    .trim()
    .replace(/R\$/gi, "")
    .replace(/\s/g, "")
    .replace(/\.(?=\d{3}(?:\D|$))/g, "")
    .replace(",", ".")
    .replace(/[^0-9.-]/g, "");
  const convertido = Number(semFormato);
  return Number.isFinite(convertido) ? convertido : null;
}

function numeroInterface(valor) {
  if (valor === null || valor === undefined || valor === "") return null;
  const convertido = Number(valor);
  return Number.isNaN(convertido) ? null : convertido;
}

function dataIso(valor) {
  if (!valor) return null;
  if (valor instanceof Date && !Number.isNaN(valor.getTime())) return valor.toISOString().slice(0, 10);
  if (typeof valor === "number") {
    const data = XLSX.SSF.parse_date_code(valor);
    return data ? `${data.y}-${String(data.m).padStart(2, "0")}-${String(data.d).padStart(2, "0")}` : null;
  }
  const stringData = String(valor).trim();
  if (!stringData) return null;
  const br = stringData.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (br) return `${br[3]}-${br[2].padStart(2, "0")}-${br[1].padStart(2, "0")}`;
  const data = new Date(stringData);
  return Number.isNaN(data.getTime()) ? null : data.toISOString().slice(0, 10);
}

function coluna(cabecalhos, alternativas) {
  for (const alternativa of alternativas) {
    const indice = cabecalhos.findIndex((cabecalho) => cabecalho.includes(alternativa));
    if (indice >= 0) return indice;
  }
  return -1;
}

function obter(linha, cabecalhos, alternativas) {
  const indice = coluna(cabecalhos, alternativas);
  return indice >= 0 ? linha[indice] : null;
}

function extrairPlanilha() {
  const workbook = XLSX.readFile(arquivo, { cellDates: true });
  const aba = workbook.Sheets["Serviços"] ?? workbook.Sheets[workbook.SheetNames[0]];
  const linhasRaw = XLSX.utils.sheet_to_json(aba, { header: 1, raw: true, defval: null });
  const linhasFormatadas = XLSX.utils.sheet_to_json(aba, { header: 1, raw: false, defval: null, dateNF: "yyyy-mm-dd" });
  const cabecalhos = (linhasRaw[0] ?? []).map((valor) => normalizarTexto(valor) ?? "");
  const registros = [];
  const diagnosticoMapeamento = { repasse_formatado: 0, repasse_interpretado_pela_interface: 0, vagas_formatadas: 0, vagas_interpretadas_pela_interface: 0 };

  for (let indice = 1; indice < linhasRaw.length; indice += 1) {
    const raw = linhasRaw[indice];
    const formatada = linhasFormatadas[indice] ?? [];
    if (!raw?.some((valor) => texto(valor))) continue;
    const processo = texto(obter(raw, cabecalhos, ["processo atual", "nº do processo", "no do processo", "processo"]));
    if (!processo) continue;
    const repasseRaw = obter(raw, cabecalhos, ["valor do repasse mensal", "total do repasse", "total repasse", "repasse mensal", "repasse"]);
    const repasseFormatado = obter(formatada, cabecalhos, ["valor do repasse mensal", "total do repasse", "total repasse", "repasse mensal", "repasse"]);
    const vagasRaw = obter(raw, cabecalhos, ["total de vagas", "vagas homologadas", "total vagas"]);
    const vagasFormatadas = obter(formatada, cabecalhos, ["total de vagas", "vagas homologadas", "total vagas"]);
    if (texto(repasseFormatado)) diagnosticoMapeamento.repasse_formatado += 1;
    if (numeroInterface(repasseFormatado) !== null) diagnosticoMapeamento.repasse_interpretado_pela_interface += 1;
    if (texto(vagasFormatadas)) diagnosticoMapeamento.vagas_formatadas += 1;
    if (numeroInterface(vagasFormatadas) !== null) diagnosticoMapeamento.vagas_interpretadas_pela_interface += 1;

    registros.push({
      processoAtual: processo,
      regiao: texto(obter(raw, cabecalhos, ["regiao"])),
      redeProtecao: texto(obter(raw, cabecalhos, ["rede de protecao", "rede"])),
      sas: texto(obter(raw, cabecalhos, ["sas"])),
      osc: texto(obter(raw, cabecalhos, ["osc"])),
      cnpj: texto(obter(raw, cabecalhos, ["cnpj"])),
      tipologia: texto(obter(raw, cabecalhos, ["tipologia"])),
    modalidade: texto(obter(raw, cabecalhos, ["modalidade"])),
    historico: texto(obter(raw, cabecalhos, ["historico"])),
    numeroEdital: texto(obter(raw, cabecalhos, ["numero edital", "nº do edital", "no do edital", "edital"])),
    termoColaboracao: texto(obter(raw, cabecalhos, ["termo de colaboracao", "termo", "tc - termo"])),
    tipoCelebracao: texto(obter(raw, cabecalhos, ["tipo de celebracao", "celebracao"])),
    nomeFantasia: texto(obter(raw, cabecalhos, ["nome fantasia"])),
    tipoImovel: texto(obter(raw, cabecalhos, ["tipo de imovel", "imovel"])),
    enderecoServico: texto(obter(raw, cabecalhos, ["endereco do servico", "endereco"])),
    distritoInstalacao: texto(obter(raw, cabecalhos, ["distrito"])),
    totalVagasHomologadas: numeroRobusto(vagasRaw),
    vagasDia: numeroRobusto(obter(raw, cabecalhos, ["vagas dia"])),
    vagasAcolhimentoNoite: (numeroRobusto(obter(raw, cabecalhos, ["poprua vagas acolhimento noite"])) ?? 0) + (numeroRobusto(obter(raw, cabecalhos, ["demais servicos de acolhimento noite"])) ?? 0),
    tempoRestante: texto(obter(raw, cabecalhos, ["tempo restante"])),
    observacao: texto(obter(raw, cabecalhos, ["observacao"])),
    planilhaReferencial: numeroRobusto(obter(raw, cabecalhos, ["planilha referencial"])),
    aluguelOsc: numeroRobusto(obter(raw, cabecalhos, ["aluguel"])),
    iptuOsc: numeroRobusto(obter(raw, cabecalhos, ["iptu"])),
    totalRepasse: numeroRobusto(repasseRaw),
    dotacao: texto(obter(raw, cabecalhos, ["dotacao"])),
      totalRepasseInterface: numeroInterface(repasseFormatado),
      totalVagasInterface: numeroInterface(vagasFormatadas),
      inicioVigencia: dataIso(obter(raw, cabecalhos, ["inicio da vigencia", "inicio"])),
      terminoVigencia: dataIso(obter(raw, cabecalhos, ["termino da vigencia", "termino"])),
    });
  }
  return { registros, diagnosticoMapeamento };
}

function soma(registros, campo) {
  return registros.reduce((acumulado, registro) => acumulado + (Number(registro[campo]) || 0), 0);
}

function vigentesNaData(registros, data) {
  const referencia = data.toISOString().slice(0, 10);
  return registros.filter((registro) => !registro.terminoVigencia || registro.terminoVigencia >= referencia);
}

function descricaoSegura(registro) {
  return {
    processoAtual: registro.processoAtual,
    sas: registro.sas,
    osc: registro.osc,
    nomeFantasia: registro.nomeFantasia,
    tipologia: registro.tipologia,
    terminoVigencia: registro.terminoVigencia,
    totalVagasHomologadas: registro.totalVagasHomologadas,
    totalRepasse: registro.totalRepasse,
  };
}

function ehTipologiaSigilosa(tipologia) {
  const valor = normalizarTexto(tipologia) ?? "";
  return valor.includes("saica") ||
    valor.includes("casa de passagem para mulheres vitimas de violencia") ||
    valor.includes("centro de acolhida para mulheres em situacao de violencia") ||
    valor.includes("servico de protecao social as criancas e adolescentes vitimas de violencia") ||
    valor.includes("spscavv");
}

function valorIgual(campo, fonte, banco) {
  if (campo === "totalRepasse" || campo === "totalVagasHomologadas") {
    const a = fonte === null || fonte === undefined ? null : Number(fonte);
    const b = banco === null || banco === undefined ? null : Number(banco);
    return a === null && b === null || (a !== null && b !== null && Math.abs(a - b) < 0.005);
  }
  if (campo === "inicioVigencia" || campo === "terminoVigencia") return dataIso(fonte) === dataIso(banco);
  return normalizarTexto(fonte) === normalizarTexto(banco);
}

function estatisticas(registros, data) {
  const vigentes = vigentesNaData(registros, data);
  return {
    registros: registros.length,
    vagas_total: soma(registros, "totalVagasHomologadas"),
    vagas_dia_total: soma(registros, "vagasDia"),
    vagas_acolhimento_noite_total: soma(registros, "vagasAcolhimentoNoite"),
    planilha_referencial_total: soma(registros, "planilhaReferencial"),
    aluguel_osc_total: soma(registros, "aluguelOsc"),
    iptu_osc_total: soma(registros, "iptuOsc"),
    repasse_total: soma(registros, "totalRepasse"),
    registros_vigentes: vigentes.length,
    vagas_vigentes: soma(vigentes, "totalVagasHomologadas"),
    vagas_dia_vigentes: soma(vigentes, "vagasDia"),
    vagas_acolhimento_noite_vigentes: soma(vigentes, "vagasAcolhimentoNoite"),
    planilha_referencial_vigente: soma(vigentes, "planilhaReferencial"),
    aluguel_osc_vigente: soma(vigentes, "aluguelOsc"),
    iptu_osc_vigente: soma(vigentes, "iptuOsc"),
    repasse_vigente: soma(vigentes, "totalRepasse"),
    registros_sem_endereco: registros.filter((registro) => !texto(registro.enderecoServico)).length,
    tipologias_com_sigilo: registros.filter((registro) => ehTipologiaSigilosa(registro.tipologia)).length,
  };
}

if (!fs.existsSync(arquivo)) throw new Error(`Arquivo não encontrado: ${arquivo}`);
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL não está disponível para a auditoria.");

progresso("Lendo a aba Serviços da planilha de julho.");
const { registros: planilha, diagnosticoMapeamento } = extrairPlanilha();
progresso(`${planilha.length} registros válidos identificados na planilha.`);
progresso("Conectando ao banco em modo somente leitura.");
const conexao = await mysql.createConnection(process.env.DATABASE_URL);
progresso("Lendo os registros atuais da tabela de serviços.");
const [banco] = await conexao.query(`
  SELECT id, processoAtual, regiao, redeProtecao, sas, osc, cnpj, tipologia, modalidade,
         historico, numeroEdital, termoColaboracao, tipoCelebracao, nomeFantasia, tipoImovel,
         enderecoServico, distritoInstalacao, totalVagasHomologadas, vagasDia, vagasAcolhimentoNoite,
         tempoRestante, observacao, planilhaReferencial, aluguelOsc, iptuOsc, totalRepasse, dotacao,
         inicioVigencia, terminoVigencia
  FROM servicos
`);
await conexao.end();
progresso(`${banco.length} registros atuais recebidos do banco.`);

const porProcessoPlanilha = new Map(planilha.map((registro) => [registro.processoAtual, registro]));
const porProcessoBanco = new Map(banco.filter((registro) => texto(registro.processoAtual)).map((registro) => [String(registro.processoAtual).trim(), registro]));
const presentesPlanilha = planilha.filter((registro) => porProcessoBanco.has(registro.processoAtual));
const presentesBanco = banco.filter((registro) => porProcessoPlanilha.has(String(registro.processoAtual ?? "").trim()));
const apenasPlanilha = planilha.filter((registro) => !porProcessoBanco.has(registro.processoAtual));
const apenasBanco = banco.filter((registro) => !porProcessoPlanilha.has(String(registro.processoAtual ?? "").trim()));
const fontePorNome = new Map();
const fontePorCnpjTipologia = new Map();
for (const registro of planilha) {
  const nome = normalizarTexto(registro.nomeFantasia);
  if (nome) fontePorNome.set(nome, registro);
  const identidade = [normalizarTexto(registro.cnpj), normalizarTexto(registro.tipologia)].filter(Boolean).join("|");
  if (identidade) fontePorCnpjTipologia.set(identidade, registro);
}
const extrasComPossivelSucessao = apenasBanco.map((registro) => {
  const processo = String(registro.processoAtual ?? "").trim();
  const mesmoNome = fontePorNome.get(normalizarTexto(registro.nomeFantasia));
  const identidade = [normalizarTexto(registro.cnpj), normalizarTexto(registro.tipologia)].filter(Boolean).join("|");
  const mesmoCnpjETipologia = fontePorCnpjTipologia.get(identidade);
  const processoNoHistorico = planilha.find((item) => normalizarTexto(item.historico)?.includes(normalizarTexto(processo)));
  return {
    ...descricaoSegura({ ...registro, inicioVigencia: dataIso(registro.inicioVigencia), terminoVigencia: dataIso(registro.terminoVigencia) }),
    ativo_na_data_referencia: !registro.terminoVigencia || dataIso(registro.terminoVigencia) >= agora.toISOString().slice(0, 10),
    sucessor_por_mesmo_nome: mesmoNome?.processoAtual ?? null,
    sucessor_por_cnpj_e_tipologia: mesmoCnpjETipologia?.processoAtual ?? null,
    citado_no_historico_de_outro_registro: processoNoHistorico?.processoAtual ?? null,
  };
});
const campos = ["regiao", "redeProtecao", "sas", "historico", "numeroEdital", "termoColaboracao", "tipoCelebracao", "osc", "cnpj", "tipologia", "modalidade", "nomeFantasia", "tipoImovel", "enderecoServico", "distritoInstalacao", "totalVagasHomologadas", "vagasDia", "vagasAcolhimentoNoite", "tempoRestante", "observacao", "planilhaReferencial", "aluguelOsc", "iptuOsc", "totalRepasse", "dotacao", "inicioVigencia", "terminoVigencia"];
const divergenciasPorCampo = Object.fromEntries(campos.map((campo) => [campo, 0]));
const divergencias = [];

for (const fonte of presentesPlanilha) {
  const registroBanco = porProcessoBanco.get(fonte.processoAtual);
  const alteracoes = campos.filter((campo) => !valorIgual(campo, fonte[campo], registroBanco[campo]));
  for (const campo of alteracoes) divergenciasPorCampo[campo] += 1;
  if (alteracoes.length) {
    divergencias.push({
      processoAtual: fonte.processoAtual,
      campos: alteracoes,
      fonte: descricaoSegura(fonte),
      banco: descricaoSegura({ ...registroBanco, inicioVigencia: dataIso(registroBanco.inicioVigencia), terminoVigencia: dataIso(registroBanco.terminoVigencia) }),
    });
  }
}

const sigilo = {
  planilha: {
    tipologias_protegidas: planilha.filter((registro) => ehTipologiaSigilosa(registro.tipologia)).length,
    tipologias_protegidas_sem_endereco: planilha.filter((registro) => ehTipologiaSigilosa(registro.tipologia) && !texto(registro.enderecoServico)).length,
  },
  banco: {
    tipologias_protegidas: banco.filter((registro) => ehTipologiaSigilosa(registro.tipologia)).length,
    tipologias_protegidas_sem_endereco: banco.filter((registro) => ehTipologiaSigilosa(registro.tipologia) && !texto(registro.enderecoServico)).length,
    registros_sas_literalmente_sigiloso: banco.filter((registro) => normalizarTexto(registro.sas) === "sigiloso").length,
  },
  correspondentes: {
    protegidos_na_planilha_com_endereco_preservado_no_banco: planilha.filter((registro) => {
      const atual = porProcessoBanco.get(registro.processoAtual);
      return ehTipologiaSigilosa(registro.tipologia) && Boolean(texto(registro.enderecoServico)) && Boolean(texto(atual?.enderecoServico));
    }).length,
    protegidos_na_planilha_sem_endereco_com_endereco_historico_no_banco: planilha.filter((registro) => {
      const atual = porProcessoBanco.get(registro.processoAtual);
      return ehTipologiaSigilosa(registro.tipologia) && !texto(registro.enderecoServico) && Boolean(texto(atual?.enderecoServico));
    }).length,
    protegidos_na_planilha_sem_endereco_e_sem_historico_no_banco: planilha.filter((registro) => {
      const atual = porProcessoBanco.get(registro.processoAtual);
      return ehTipologiaSigilosa(registro.tipologia) && !texto(registro.enderecoServico) && !texto(atual?.enderecoServico);
    }).length,
  },
};

const resultado = {
  arquivo: path.basename(arquivo),
  data_referencia: agora.toISOString().slice(0, 10),
  diagnostico_importacao_interface: diagnosticoMapeamento,
  comparacao_chaves: {
    processos_planilha: porProcessoPlanilha.size,
    processos_banco: porProcessoBanco.size,
    processos_correspondentes: presentesPlanilha.length,
    somente_planilha: apenasPlanilha.length,
    somente_banco: apenasBanco.length,
    amostra_somente_planilha: apenasPlanilha.slice(0, 25).map(descricaoSegura),
    amostra_somente_banco: apenasBanco.slice(0, 25).map(descricaoSegura),
    registros_fora_da_planilha: {
      ativos: extrasComPossivelSucessao.filter((registro) => registro.ativo_na_data_referencia).length,
      vencidos: extrasComPossivelSucessao.filter((registro) => !registro.ativo_na_data_referencia).length,
      com_possivel_sucessor_por_nome: extrasComPossivelSucessao.filter((registro) => registro.sucessor_por_mesmo_nome).length,
      com_possivel_sucessor_por_cnpj_e_tipologia: extrasComPossivelSucessao.filter((registro) => registro.sucessor_por_cnpj_e_tipologia).length,
      citados_no_historico_de_outro_registro: extrasComPossivelSucessao.filter((registro) => registro.citado_no_historico_de_outro_registro).length,
      amostra_ativos: extrasComPossivelSucessao.filter((registro) => registro.ativo_na_data_referencia).slice(0, 50),
    },
  },
  totais: {
    planilha: estatisticas(planilha, agora),
    banco_completo: estatisticas(banco.map((registro) => ({ ...registro, inicioVigencia: dataIso(registro.inicioVigencia), terminoVigencia: dataIso(registro.terminoVigencia) })), agora),
    banco_apenas_processos_da_planilha: estatisticas(presentesBanco.map((registro) => ({ ...registro, inicioVigencia: dataIso(registro.inicioVigencia), terminoVigencia: dataIso(registro.terminoVigencia) })), agora),
  },
  divergencias: {
    registros_com_alguma_divergencia: divergencias.length,
    por_campo: divergenciasPorCampo,
    amostra: divergencias.slice(0, 100),
    amostra_nao_financeira: divergencias.filter((divergencia) =>
      divergencia.campos.some((campo) => campo !== "totalRepasse")
    ).slice(0, 100),
  },
  sigilo,
};

fs.mkdirSync(path.dirname(destino), { recursive: true });
fs.writeFileSync(destino, JSON.stringify(resultado, null, 2));
progresso(`Comparativo salvo em ${destino}.`);
console.log(JSON.stringify({
  chaves: resultado.comparacao_chaves,
  totais: resultado.totais,
  divergencias: { registros: resultado.divergencias.registros_com_alguma_divergencia, por_campo: resultado.divergencias.por_campo },
  sigilo: resultado.sigilo,
  mapeamento: resultado.diagnostico_importacao_interface,
}, null, 2));
process.exit(0);
