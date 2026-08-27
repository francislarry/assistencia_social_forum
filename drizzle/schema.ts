import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  double,
  boolean,
  json,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Tabela principal de serviços/parcerias
export const servicos = mysqlTable("servicos", {
  id: int("id").autoincrement().primaryKey(),
  regiao: varchar("regiao", { length: 64 }),
  redeProtecao: varchar("redeProtecao", { length: 64 }),
  sas: varchar("sas", { length: 128 }),
  historico: text("historico"),
  numeroEdital: varchar("numeroEdital", { length: 64 }),
  termoColaboracao: varchar("termoColaboracao", { length: 64 }),
  tipoCelebracao: varchar("tipoCelebracao", { length: 64 }),
  processoAtual: varchar("processoAtual", { length: 64 }),
  osc: varchar("osc", { length: 512 }),
  cnpj: varchar("cnpj", { length: 32 }),
  tipologia: varchar("tipologia", { length: 512 }),
  modalidade: varchar("modalidade", { length: 512 }),
  totalVagasHomologadas: int("totalVagasHomologadas"),
  vagasDia: int("vagasDia"),
  vagasAcolhimentoNoite: int("vagasAcolhimentoNoite"),
  nomeFantasia: varchar("nomeFantasia", { length: 512 }),
  tipoImovel: text("tipoImovel"),
  enderecoServico: text("enderecoServico"),
  distritoInstalacao: varchar("distritoInstalacao", { length: 128 }),
  inicioVigencia: timestamp("inicioVigencia"),
  terminoVigencia: timestamp("terminoVigencia"),
  tempoRestante: varchar("tempoRestante", { length: 128 }),
  observacao: text("observacao"),
  planilhaReferencial: double("planilhaReferencial"),
  aluguelOsc: double("aluguelOsc"),
  iptuOsc: double("iptuOsc"),
  totalRepasse: double("totalRepasse"),
  dotacao: text("dotacao"),
  emListaAtual: boolean("emListaAtual").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Servico = typeof servicos.$inferSelect;
export type InsertServico = typeof servicos.$inferInsert;

// Tabela de gestores de parceria
export const gestores = mysqlTable("gestores", {
  id: int("id").autoincrement().primaryKey(),
  sas: varchar("sas", { length: 128 }),
  termoColaboracao: varchar("termoColaboracao", { length: 64 }),
  processoAtual: varchar("processoAtual", { length: 64 }),
  organizacao: varchar("organizacao", { length: 512 }),
  cnpj: varchar("cnpj", { length: 32 }),
  emailOsc: varchar("emailOsc", { length: 320 }),
  representanteLegal: varchar("representanteLegal", { length: 256 }),
  enderecoOsc: text("enderecoOsc"),
  tipoServico: varchar("tipoServico", { length: 512 }),
  modalidade: varchar("modalidade", { length: 512 }),
  enderecoServico: text("enderecoServico"),
  distritoInstalacao: varchar("distritoInstalacao", { length: 128 }),
  gestorParceria: varchar("gestorParceria", { length: 256 }),
  suplente: varchar("suplente", { length: 256 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Gestor = typeof gestores.$inferSelect;
export type InsertGestor = typeof gestores.$inferInsert;

// Observações do mês
export const obsMes = mysqlTable("obs_mes", {
  id: int("id").autoincrement().primaryKey(),
  sasUnidade: varchar("sasUnidade", { length: 128 }),
  tc: varchar("tc", { length: 64 }),
  processo: varchar("processo", { length: 64 }),
  organizacao: varchar("organizacao", { length: 512 }),
  tipologia: varchar("tipologia", { length: 512 }),
  modalidade: varchar("modalidade", { length: 512 }),
  vagas: int("vagas"),
  nomeFantasia: varchar("nomeFantasia", { length: 512 }),
  vigenciaInicio: timestamp("vigenciaInicio"),
  vigenciaFim: timestamp("vigenciaFim"),
  observacao: text("observacao"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ObsMes = typeof obsMes.$inferSelect;
export type InsertObsMes = typeof obsMes.$inferInsert;

// Notas livres do mês (anotações gerais)
export const notasMes = mysqlTable("notas_mes", {
  id: int("id").autoincrement().primaryKey(),
  titulo: varchar("titulo", { length: 256 }),
  texto: text("texto").notNull(),
  autor: varchar("autor", { length: 256 }),
  criadoEm: timestamp("criadoEm").defaultNow().notNull(),
});
export type NotaMes = typeof notasMes.$inferSelect;
export type InsertNotaMes = typeof notasMes.$inferInsert;

// Filtros salvos pelos usuários
export const filtrosSalvos = mysqlTable("filtros_salvos", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  nome: varchar("nome", { length: 128 }).notNull(),
  filtros: json("filtros").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type FiltroSalvo = typeof filtrosSalvos.$inferSelect;
export type InsertFiltroSalvo = typeof filtrosSalvos.$inferInsert;

// Contratos Administrativos
export const contratos = mysqlTable("contratos", {
  id: int("id").autoincrement().primaryKey(),
  processoSei: varchar("processoSei", { length: 128 }),
  empresa: text("empresa"),
  nomeEmpresa: text("nomeEmpresa"),
  cnpjEmpresa: varchar("cnpjEmpresa", { length: 32 }),
  objetoEspecifico: varchar("objetoEspecifico", { length: 256 }),
  objetoDetalhado: text("objetoDetalhado"),
  tipoObjeto: varchar("tipoObjeto", { length: 128 }),
  instrumento: text("instrumento"),
  modalidade: text("modalidade"),
  contratoOuAta: varchar("contratoOuAta", { length: 32 }),
  inicioContrato: timestamp("inicioContrato"),
  terminoVigencia: timestamp("terminoVigencia"),
  valor: double("valor"),
  dotacao: text("dotacao"),
  ano: int("ano"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Contrato = typeof contratos.$inferSelect;
export type InsertContrato = typeof contratos.$inferInsert;

// Inscrições no Conselho Municipal de Assistência Social (COMAS)
export const inscricoesComas = mysqlTable("inscricoes_comas", {
  id: int("id").autoincrement().primaryKey(),
  inscricao: varchar("inscricao", { length: 64 }).notNull().unique(), // ex: 1/2011-ORG
  tipoInscricao: varchar("tipoInscricao", { length: 32 }), // ENTIDADE, SERVIÇO, PROGRAMA, PROJETO, BENEFICIO
  status: varchar("status", { length: 32 }), // INSCRITA
  nome: text("nome"),
  cnpj: varchar("cnpj", { length: 32 }),
  cnpjFilial: text("cnpjFilial"),
  descricao: text("descricao"),
  sas: varchar("sas", { length: 128 }),
  resolucaoInscricao: text("resolucaoInscricao"),
  resolucaoAlteracao: text("resolucaoAlteracao"),
  resolucaoManutencoes: text("resolucaoManutencoes"),
  statusManutencao: varchar("statusManutencao", { length: 32 }), // REGULAR, IRREGULAR
  proximaManutencao: int("proximaManutencao"), // ano
  historicoEntrega: text("historicoEntrega"),
  enderecoSede: text("enderecoSede"),
  enderecoFilial: text("enderecoFilial"),
  email: text("email"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type InscricaoComas = typeof inscricoesComas.$inferSelect;
export type InsertInscricaoComas = typeof inscricoesComas.$inferInsert;

// Histórico de importações de planilhas
export const importacaoHistorico = mysqlTable("importacao_historico", {
  id: int("id").autoincrement().primaryKey(),
  tipo: varchar("tipo", { length: 32 }).notNull(), // 'servicos' | 'contratos' | 'comas'
  mesReferencia: varchar("mesReferencia", { length: 32 }), // ex: '2026-02'
  nomeArquivo: varchar("nomeArquivo", { length: 256 }),
  totalRegistros: int("totalRegistros"),
  inseridos: int("inseridos"),
  atualizados: int("atualizados"),
  removidos: int("removidos"),
  repasseAntes: double("repasseAntes"),
  repasseDepois: double("repasseDepois"),
  vagasAntes: int("vagasAntes"),
  vagasDepois: int("vagasDepois"),
  servicosAntes: int("servicosAntes"),
  servicosDepois: int("servicosDepois"),
  importadoPor: varchar("importadoPor", { length: 256 }),
  snapshotId: int("snapshotId"), // FK para importacao_snapshot
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ImportacaoHistorico = typeof importacaoHistorico.$inferSelect;
export type InsertImportacaoHistorico = typeof importacaoHistorico.$inferInsert;

// Snapshot dos dados antes de cada importação (para rollback)
export const importacaoSnapshot = mysqlTable("importacao_snapshot", {
  id: int("id").autoincrement().primaryKey(),
  historicoId: int("historicoId").notNull(),
  dados: json("dados").notNull(), // array de todos os registros antes da importação
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ImportacaoSnapshot = typeof importacaoSnapshot.$inferSelect;
export type InsertImportacaoSnapshot = typeof importacaoSnapshot.$inferInsert;

// Diff campo a campo de cada importação
export const importacaoDiff = mysqlTable("importacao_diff", {
  id: int("id").autoincrement().primaryKey(),
  historicoId: int("historicoId").notNull(),
  processoAtual: varchar("processoAtual", { length: 128 }).notNull(),
  nomeServico: varchar("nomeServico", { length: 512 }),
  osc: varchar("osc", { length: 512 }),
  tipoAlteracao: varchar("tipoAlteracao", { length: 16 }).notNull(), // 'inserido' | 'atualizado' | 'removido'
  camposAlterados: json("camposAlterados"), // [{campo, antes, depois}]
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type ImportacaoDiff = typeof importacaoDiff.$inferSelect;
export type InsertImportacaoDiff = typeof importacaoDiff.$inferInsert;
