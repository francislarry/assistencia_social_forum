import fs from "node:fs";
import path from "node:path";
import XLSXmod from "xlsx";

const XLSX = XLSXmod.default || XLSXmod;
const arquivo = process.argv[2] ?? "/home/ubuntu/upload/07_ResumodasParcerias_Julho_2026v2.xlsx";
const destino = "/home/ubuntu/auditoria_julho/analise_planilha_julho.json";

function normalizar(valor) {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function celulaPreenchida(valor) {
  return valor !== null && valor !== undefined && String(valor).trim() !== "";
}

function numero(valor) {
  if (valor === null || valor === undefined || valor === "") return null;
  if (typeof valor === "number") return Number.isFinite(valor) ? valor : null;
  const texto = String(valor).trim();
  if (!texto) return null;
  const limpo = texto
    .replace(/R\$/gi, "")
    .replace(/\s/g, "")
    .replace(/\.(?=\d{3}(?:\D|$))/g, "")
    .replace(",", ".")
    .replace(/[^0-9.-]/g, "");
  const convertido = Number(limpo);
  return Number.isFinite(convertido) ? convertido : null;
}

function resumoNumerico(valores) {
  const preenchidos = valores.map(numero).filter((v) => v !== null);
  return {
    quantidade_preenchida: preenchidos.length,
    soma: preenchidos.reduce((acumulado, valor) => acumulado + valor, 0),
    minimo: preenchidos.length ? Math.min(...preenchidos) : null,
    maximo: preenchidos.length ? Math.max(...preenchidos) : null,
  };
}

function localizarColuna(cabecalhos, termos) {
  for (const termo of termos) {
    const indice = cabecalhos.findIndex((cabecalho) => cabecalho.includes(termo));
    if (indice >= 0) return indice;
  }
  return -1;
}

function analisarAba(nome, worksheet) {
  const matriz = XLSX.utils.sheet_to_json(worksheet, {
    header: 1,
    raw: true,
    defval: null,
    blankrows: false,
  });
  const primeiraLinha = matriz[0] ?? [];
  const cabecalhos = primeiraLinha.map(normalizar);
  const linhas = matriz.slice(1).filter((linha) => linha.some(celulaPreenchida));
  const indiceProcesso = localizarColuna(cabecalhos, ["processo atual", "nº do processo", "no do processo", "processo"]);
  const indiceVagas = localizarColuna(cabecalhos, ["total de vagas", "vagas homologadas", "total vagas"]);
  const indiceRepasseMensal = localizarColuna(cabecalhos, ["valor do repasse mensal", "repasse mensal"]);
  const indiceRepasseTotal = localizarColuna(cabecalhos, ["total do repasse", "total repasse"]);
  const indiceEndereco = localizarColuna(cabecalhos, ["endereco do servico", "endereco"]);
  const indiceSas = localizarColuna(cabecalhos, ["sas"]);

  const processos = indiceProcesso >= 0
    ? linhas.map((linha) => String(linha[indiceProcesso] ?? "").trim()).filter(Boolean)
    : [];
  const frequenciaProcesso = new Map();
  for (const processo of processos) {
    frequenciaProcesso.set(processo, (frequenciaProcesso.get(processo) ?? 0) + 1);
  }
  const duplicados = [...frequenciaProcesso.entries()]
    .filter(([, quantidade]) => quantidade > 1)
    .map(([processo, quantidade]) => ({ processo, quantidade }))
    .sort((a, b) => b.quantidade - a.quantidade || a.processo.localeCompare(b.processo));

  const enderecosVazios = indiceEndereco >= 0
    ? linhas.filter((linha) => !celulaPreenchida(linha[indiceEndereco])).length
    : null;
  const sigilosos = indiceSas >= 0
    ? linhas.filter((linha) => normalizar(linha[indiceSas]) === "sigiloso").length
    : null;

  return {
    nome,
    linhas_totais_com_cabecalho: matriz.length,
    linhas_de_dados: linhas.length,
    cabecalhos: primeiraLinha.map((valor) => String(valor ?? "").trim()),
    colunas_detectadas: {
      processo: indiceProcesso >= 0 ? primeiraLinha[indiceProcesso] : null,
      vagas: indiceVagas >= 0 ? primeiraLinha[indiceVagas] : null,
      repasse_mensal: indiceRepasseMensal >= 0 ? primeiraLinha[indiceRepasseMensal] : null,
      repasse_total: indiceRepasseTotal >= 0 ? primeiraLinha[indiceRepasseTotal] : null,
      endereco: indiceEndereco >= 0 ? primeiraLinha[indiceEndereco] : null,
      sas: indiceSas >= 0 ? primeiraLinha[indiceSas] : null,
    },
    processos: {
      preenchidos: processos.length,
      distintos: frequenciaProcesso.size,
      sem_processo: indiceProcesso >= 0 ? linhas.length - processos.length : null,
      duplicados: duplicados.length,
      amostra_duplicados: duplicados.slice(0, 25),
    },
    vagas: indiceVagas >= 0 ? resumoNumerico(linhas.map((linha) => linha[indiceVagas])) : null,
    repasse_mensal: indiceRepasseMensal >= 0 ? resumoNumerico(linhas.map((linha) => linha[indiceRepasseMensal])) : null,
    repasse_total: indiceRepasseTotal >= 0 ? resumoNumerico(linhas.map((linha) => linha[indiceRepasseTotal])) : null,
    endereco: {
      coluna_disponivel: indiceEndereco >= 0,
      vazios: enderecosVazios,
    },
    sigilo: {
      coluna_sas_disponivel: indiceSas >= 0,
      registros_com_sas_sigiloso: sigilosos,
    },
  };
}

if (!fs.existsSync(arquivo)) {
  throw new Error(`Arquivo não encontrado: ${arquivo}`);
}

const workbook = XLSX.readFile(arquivo, { cellDates: true, raw: true });
const resultado = {
  arquivo: path.basename(arquivo),
  data_analise_utc: new Date().toISOString(),
  abas: workbook.SheetNames.map((nome) => analisarAba(nome, workbook.Sheets[nome])),
};

fs.mkdirSync(path.dirname(destino), { recursive: true });
fs.writeFileSync(destino, JSON.stringify(resultado, null, 2));
console.log(`Análise salva em ${destino}`);
for (const aba of resultado.abas) {
  console.log(`${aba.nome}: ${aba.linhas_de_dados} linhas | ${aba.processos.distintos} processos distintos`);
}
