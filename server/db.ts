import { and, asc, count, desc, eq, gte, ilike, isNotNull, isNull, like, lt, lte, notInArray, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, contratos, filtrosSalvos, gestores, notasMes, obsMes, servicos, users, inscricoesComas, InsertInscricaoComas, importacaoHistorico, importacaoSnapshot, importacaoDiff } from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  try {
    const values: InsertUser = { openId: user.openId };
    const updateSet: Record<string, unknown> = {};
    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];
    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };
    textFields.forEach(assignNullable);
    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }
    if (!values.lastSignedIn) values.lastSignedIn = new Date();
    if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
    await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ---- Serviços ----

export interface ServicoFilters {
  search?: string;
  regiao?: string;
  sas?: string;
  redeProtecao?: string;
  tipologia?: string;
  osc?: string;
  tipoCelebracao?: string;
  cnpj?: string;
  vencimentoAte?: number; // dias
  status?: "ativo" | "vencido"; // filtro por status de vigência
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDir?: "asc" | "desc";
}

export async function listServicos(filters: ServicoFilters = {}) {
  const db = await getDb();
  if (!db) return { data: [], total: 0 };

  const {
    search,
    regiao,
    sas,
    redeProtecao,
    tipologia,
    osc,
    tipoCelebracao,
    cnpj,
    vencimentoAte,
    status,
    page = 1,
    pageSize = 20,
    sortBy = "id",
    sortDir = "asc",
  } = filters;

  const conditions = [];

  if (search) {
    conditions.push(
      or(
        ilike(servicos.nomeFantasia, `%${search}%`),
        ilike(servicos.osc, `%${search}%`),
        ilike(servicos.tipologia, `%${search}%`),
        ilike(servicos.sas, `%${search}%`),
        ilike(servicos.processoAtual, `%${search}%`),
        ilike(servicos.termoColaboracao, `%${search}%`)
      )
    );
  }
  if (regiao && regiao !== "all") conditions.push(eq(servicos.regiao, regiao));
  if (sas && sas !== "all") conditions.push(eq(servicos.sas, sas));
  if (redeProtecao && redeProtecao !== "all") conditions.push(eq(servicos.redeProtecao, redeProtecao));
  if (tipologia && tipologia !== "all") conditions.push(like(servicos.tipologia, `%${tipologia}%`));
  if (osc && osc !== "all") conditions.push(like(servicos.osc, `%${osc}%`));
  if (cnpj && cnpj.trim()) conditions.push(like(servicos.cnpj, `%${cnpj.trim()}%`));
  if (tipoCelebracao && tipoCelebracao !== "all") {
    conditions.push(like(servicos.tipoCelebracao, `%${tipoCelebracao}%`));
  }
  if (vencimentoAte) {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + vencimentoAte);
    conditions.push(
      and(
        isNotNull(servicos.terminoVigencia),
        lte(servicos.terminoVigencia, futureDate)
      )
    );
  }
  if (status === "ativo") {
    conditions.push(
      and(
        eq(servicos.emListaAtual, true),
        or(
          isNull(servicos.terminoVigencia),
          gte(servicos.terminoVigencia, sql`CURDATE()`)
        )
      )
    );
  } else if (status === "vencido") {
    conditions.push(
      or(
        eq(servicos.emListaAtual, false),
        and(
          isNotNull(servicos.terminoVigencia),
          lt(servicos.terminoVigencia, sql`CURDATE()`)
        )
      )
    );
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const validSortCols: Record<string, any> = {
    id: servicos.id,
    regiao: servicos.regiao,
    sas: servicos.sas,
    osc: servicos.osc,
    nomeFantasia: servicos.nomeFantasia,
    tipologia: servicos.tipologia,
    totalVagasHomologadas: servicos.totalVagasHomologadas,
    totalRepasse: servicos.totalRepasse,
    terminoVigencia: servicos.terminoVigencia,
    inicioVigencia: servicos.inicioVigencia,
  };
  const sortCol = validSortCols[sortBy] ?? servicos.id;
  const orderFn = sortDir === "desc" ? desc : asc;

  const [totalResult, data] = await Promise.all([
    db.select({ count: count() }).from(servicos).where(where),
    db
      .select()
      .from(servicos)
      .where(where)
      .orderBy(orderFn(sortCol))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
  ]);

  return { data, total: totalResult[0]?.count ?? 0 };
}

export async function getServico(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(servicos).where(eq(servicos.id, id)).limit(1);
  return result[0] ?? null;
}

export async function getServicoByProcesso(processoAtual: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db
    .select()
    .from(servicos)
    .where(eq(servicos.processoAtual, processoAtual))
    .limit(1);
  return result[0] ?? null;
}

export async function createServico(data: Omit<typeof servicos.$inferInsert, "id" | "createdAt" | "updatedAt">) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(servicos).values(data);
  return result;
}

export async function updateServico(id: number, data: Partial<typeof servicos.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(servicos).set(data).where(eq(servicos.id, id));
}

export async function deleteServico(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(servicos).where(eq(servicos.id, id));
}

export async function bulkInsertServicos(rows: (typeof servicos.$inferInsert)[]) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const BATCH = 50;
  let inserted = 0;
  for (let i = 0; i < rows.length; i += BATCH) {
    await db.insert(servicos).values(rows.slice(i, i + BATCH));
    inserted += Math.min(BATCH, rows.length - i);
  }
  return inserted;
}

// ---- Dashboard Stats ----

export async function getDashboardStats() {
  const db = await getDb();
  if (!db) return null;

  // Filtro: apenas serviços ativos (vigentes)
  const apenasAtivos = or(
    and(
      eq(servicos.emListaAtual, true),
      or(
        isNull(servicos.terminoVigencia),
        gte(servicos.terminoVigencia, sql`CURDATE()`)
      )
    )
  );
  const [totals] = await db.select({
    totalServicos: count(),
    totalVagas: sql<number>`SUM(${servicos.totalVagasHomologadas})`,
    totalRepasse: sql<number>`SUM(${servicos.totalRepasse})`,
    totalVagasNoite: sql<number>`SUM(${servicos.vagasAcolhimentoNoite})`,
  }).from(servicos).where(apenasAtivos);
  const porRegiao = await db
    .select({ regiao: servicos.regiao, total: count(), repasse: sql<number>`SUM(${servicos.totalRepasse})` })
    .from(servicos)
    .where(apenasAtivos)
    .groupBy(servicos.regiao)
    .orderBy(desc(count()));
  const porProtecao = await db
    .select({ redeProtecao: servicos.redeProtecao, total: count(), vagas: sql<number>`SUM(${servicos.totalVagasHomologadas})` })
    .from(servicos)
    .where(apenasAtivos)
    .groupBy(servicos.redeProtecao)
    .orderBy(desc(count()));
  const porTipologia = await db
    .select({ tipologia: servicos.tipologia, total: count() })
    .from(servicos)
    .where(apenasAtivos)
    .groupBy(servicos.tipologia)
    .orderBy(desc(count()))
    .limit(10);
  const porSas = await db
    .select({ sas: servicos.sas, total: count(), repasse: sql<number>`SUM(${servicos.totalRepasse})` })
    .from(servicos)
    .where(apenasAtivos)
    .groupBy(servicos.sas)
    .orderBy(desc(sql<number>`SUM(${servicos.totalRepasse})`))
    .limit(15);

  // Alertas: contratos vencendo em até 90 dias
  const hoje = new Date();
  const em90dias = new Date();
  em90dias.setDate(hoje.getDate() + 90);

  const alertas = await db
    .select({
      id: servicos.id,
      nomeFantasia: servicos.nomeFantasia,
      osc: servicos.osc,
      sas: servicos.sas,
      terminoVigencia: servicos.terminoVigencia,
      tempoRestante: servicos.tempoRestante,
      regiao: servicos.regiao,
    })
    .from(servicos)
    .where(
      and(
        isNotNull(servicos.terminoVigencia),
        lte(servicos.terminoVigencia, em90dias)
      )
    )
    .orderBy(asc(servicos.terminoVigencia))
    .limit(50);

  return { totals, porRegiao, porProtecao, porTipologia, porSas, alertas };
}

// ---- Gestores ----

export async function getGestorByProcesso(processoAtual: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(gestores).where(eq(gestores.processoAtual, processoAtual)).limit(1);
  return result[0] ?? null;
}

export async function upsertGestores(
  rows: (typeof gestores.$inferInsert)[]
): Promise<UpsertResult> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");

  let inserted = 0;
  let updated = 0;
  let unchanged = 0;
  let errors = 0;

  for (const row of rows) {
    try {
      const processoAtual = row.processoAtual?.trim();
      if (!processoAtual) {
        errors++;
        continue;
      }
      const existing = await db
        .select()
        .from(gestores)
        .where(eq(gestores.processoAtual, processoAtual))
        .limit(1);
      if (!existing.length) {
        await db.insert(gestores).values(row);
        inserted++;
        continue;
      }

      const anterior = existing[0];
      const dadosAtualizados = { ...row };
      if (!dadosAtualizados.enderecoServico && anterior.enderecoServico) {
        dadosAtualizados.enderecoServico = anterior.enderecoServico;
      }
      if (!dadosAtualizados.enderecoOsc && anterior.enderecoOsc) {
        dadosAtualizados.enderecoOsc = anterior.enderecoOsc;
      }
      if (!dadosAtualizados.distritoInstalacao && anterior.distritoInstalacao) {
        dadosAtualizados.distritoInstalacao = anterior.distritoInstalacao;
      }
      await db.update(gestores).set(dadosAtualizados).where(eq(gestores.id, anterior.id));
      updated++;
    } catch {
      errors++;
    }
  }
  return { inserted, updated, unchanged, errors };
}

export async function listGestores(page = 1, pageSize = 20, search?: string) {
  const db = await getDb();
  if (!db) return { data: [], total: 0 };

  const where = search
    ? or(
        ilike(gestores.organizacao, `%${search}%`),
        ilike(gestores.gestorParceria, `%${search}%`),
        ilike(gestores.sas, `%${search}%`)
      )
    : undefined;

  const [totalResult, data] = await Promise.all([
    db.select({ count: count() }).from(gestores).where(where),
    db.select().from(gestores).where(where).limit(pageSize).offset((page - 1) * pageSize),
  ]);

  return { data, total: totalResult[0]?.count ?? 0 };
}

// ---- Obs do Mês ----

export async function listObsMes() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(obsMes).orderBy(desc(obsMes.createdAt));
}

/** A aba "Obs do Mês" representa a competência atual e por isso é substituída integralmente. */
export async function substituirObsMes(rows: (typeof obsMes.$inferInsert)[]): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(obsMes);
  if (!rows.length) return 0;
  await db.insert(obsMes).values(rows);
  return rows.length;
}

// ---- Filtros Salvos ----

export async function listFiltrosSalvos(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(filtrosSalvos).where(eq(filtrosSalvos.userId, userId)).orderBy(desc(filtrosSalvos.createdAt));
}

export async function createFiltroSalvo(userId: number, nome: string, filtros: unknown) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(filtrosSalvos).values({ userId, nome, filtros });
}

export async function deleteFiltroSalvo(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(filtrosSalvos).where(and(eq(filtrosSalvos.id, id), eq(filtrosSalvos.userId, userId)));
}

// ---- Notas Livres do Mês ----
export async function listNotasMes() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(notasMes).orderBy(desc(notasMes.criadoEm));
}
export async function createNotaMes(titulo: string | null, texto: string, autor: string) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(notasMes).values({ titulo, texto, autor });
}
export async function deleteNotaMes(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(notasMes).where(eq(notasMes.id, id));
}
// ---- Gerenciamento de Usuários ----

export async function listUsers() {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    id: users.id,
    name: users.name,
    email: users.email,
    role: users.role,
    loginMethod: users.loginMethod,
    createdAt: users.createdAt,
    lastSignedIn: users.lastSignedIn,
  }).from(users).orderBy(asc(users.createdAt));
}

export async function updateUserRole(userId: number, role: "admin" | "user") {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(users).set({ role }).where(eq(users.id, userId));
}

// ---- Upsert inteligente de serviços (importação mensal) ----

export interface UpsertResult {
  inserted: number;
  updated: number;
  unchanged: number;
  errors: number;
}

// Campos que devem ser comparados no diff (rótulos legíveis para o usuário)
const CAMPOS_DIFF: Array<{ key: keyof typeof servicos.$inferSelect; label: string }> = [
  { key: 'totalRepasse', label: 'Repasse Mensal' },
  { key: 'totalVagasHomologadas', label: 'Vagas Homologadas' },
  { key: 'vagasDia', label: 'Vagas Dia' },
  { key: 'vagasAcolhimentoNoite', label: 'Vagas Noite' },
  { key: 'sas', label: 'SAS' },
  { key: 'regiao', label: 'Região' },
  { key: 'osc', label: 'OSC' },
  { key: 'tipologia', label: 'Tipologia' },
  { key: 'modalidade', label: 'Modalidade' },
  { key: 'nomeFantasia', label: 'Nome Fantasia' },
  { key: 'enderecoServico', label: 'Endereço' },
  { key: 'distritoInstalacao', label: 'Distrito' },
  { key: 'inicioVigencia', label: 'Início Vigência' },
  { key: 'terminoVigencia', label: 'Término Vigência' },
  { key: 'planilhaReferencial', label: 'Planilha Referencial' },
  { key: 'aluguelOsc', label: 'Aluguel OSC' },
  { key: 'iptuOsc', label: 'IPTU OSC' },
];

export type DiffEntry = { campo: string; antes: string | null; depois: string | null };
export type ServicoDiff = {
  processoAtual: string;
  nomeServico: string | null;
  osc: string | null;
  tipoAlteracao: 'inserido' | 'atualizado' | 'removido';
  camposAlterados: DiffEntry[];
};

export async function upsertServicos(rows: (typeof servicos.$inferInsert)[]): Promise<UpsertResult & { diffs: ServicoDiff[] }> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  let inserted = 0;
  let updated = 0;
  let unchanged = 0;
  let errors = 0;
  const diffs: ServicoDiff[] = [];
  const BATCH = 50;
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH);
    for (const row of batch) {
      try {
        const key = row.processoAtual?.trim();
        if (!key) {
          await db.insert(servicos).values(row);
          inserted++;
          diffs.push({ processoAtual: '', nomeServico: row.nomeFantasia ?? null, osc: row.osc ?? null, tipoAlteracao: 'inserido', camposAlterados: [] });
          continue;
        }
        const existing = await db
          .select()
          .from(servicos)
          .where(eq(servicos.processoAtual, key))
          .limit(1);
        if (existing.length === 0) {
          await db.insert(servicos).values(row);
          inserted++;
          diffs.push({ processoAtual: key, nomeServico: row.nomeFantasia ?? null, osc: row.osc ?? null, tipoAlteracao: 'inserido', camposAlterados: [] });
        } else {
          const prev = existing[0];
          // Proteção 1: Preservar SAS/região/distrito reais quando nova planilha traz SIGILOSO
          const updateData = { ...row, emListaAtual: true };
          if (row.sas === 'SIGILOSO' && prev.sas && prev.sas !== 'SIGILOSO') {
            updateData.sas = prev.sas;
            updateData.regiao = prev.regiao ?? row.regiao;
            updateData.distritoInstalacao = prev.distritoInstalacao ?? row.distritoInstalacao;
          }
          // Proteção 2: Nunca sobrescrever endereço/distrito com valor vazio
          if (!updateData.enderecoServico && prev.enderecoServico) {
            updateData.enderecoServico = prev.enderecoServico;
          }
          if (!updateData.distritoInstalacao && prev.distritoInstalacao) {
            updateData.distritoInstalacao = prev.distritoInstalacao;
          }
          if (!updateData.regiao && prev.regiao) {
            updateData.regiao = prev.regiao;
          }
          // Calcular diff campo a campo
          const camposAlterados: DiffEntry[] = [];
          for (const { key: campo, label } of CAMPOS_DIFF) {
            const antes = prev[campo as keyof typeof prev];
            const depois = updateData[campo as keyof typeof updateData];
            const antesStr = antes !== null && antes !== undefined ? String(antes) : null;
            const depoisStr = depois !== null && depois !== undefined ? String(depois) : null;
            if (antesStr !== depoisStr) {
              camposAlterados.push({ campo: label, antes: antesStr, depois: depoisStr });
            }
          }
          if (camposAlterados.length > 0 || prev.emListaAtual !== true) {
            await db.update(servicos).set(updateData).where(eq(servicos.id, prev.id));
            updated++;
            diffs.push({ processoAtual: key, nomeServico: row.nomeFantasia ?? null, osc: row.osc ?? null, tipoAlteracao: 'atualizado', camposAlterados });
          } else {
            unchanged++;
          }
        }
      } catch {
        errors++;
      }
    }
  }
  return { inserted, updated, unchanged, errors, diffs };
}

/**
 * Mantém no banco os registros que não constam na planilha mais recente, porém
 * os desloca para o histórico, evitando que sejam somados aos indicadores atuais.
 */
export async function arquivarServicosAusentesDaListaAtual(processosAtuais: string[]): Promise<number> {
  const db = await getDb();
  if (!db || processosAtuais.length === 0) return 0;
  const resultado = await db
    .update(servicos)
    .set({ emListaAtual: false })
    .where(and(eq(servicos.emListaAtual, true), notInArray(servicos.processoAtual, processosAtuais)));
  return Number((resultado as any)[0]?.affectedRows ?? (resultado as any).affectedRows ?? 0);
}

// ---- Opções de filtro ----

export async function getFilterOptions() {
  const db = await getDb();
  if (!db) return { regioes: [], sasList: [], redeProtecao: [], tipologias: [], tipoCelebracao: [] };

  const [regioes, sasList, redeProtecao, tipologias, tipoCelebracao] = await Promise.all([
    db.selectDistinct({ value: servicos.regiao }).from(servicos).where(isNotNull(servicos.regiao)).orderBy(asc(servicos.regiao)),
    db.selectDistinct({ value: servicos.sas }).from(servicos).where(isNotNull(servicos.sas)).orderBy(asc(servicos.sas)),
    db.selectDistinct({ value: servicos.redeProtecao }).from(servicos).where(isNotNull(servicos.redeProtecao)).orderBy(asc(servicos.redeProtecao)),
    db.selectDistinct({ value: servicos.tipologia }).from(servicos).where(isNotNull(servicos.tipologia)).orderBy(asc(servicos.tipologia)),
    db.selectDistinct({ value: servicos.tipoCelebracao }).from(servicos).where(isNotNull(servicos.tipoCelebracao)).orderBy(asc(servicos.tipoCelebracao)),
  ]);

  return {
    regioes: regioes.map((r) => r.value).filter(Boolean),
    sasList: sasList.map((r) => r.value).filter(Boolean),
    redeProtecao: redeProtecao.map((r) => r.value).filter(Boolean),
    tipologias: tipologias.map((r) => r.value).filter(Boolean),
    tipoCelebracao: tipoCelebracao.map((r) => r.value?.trim()).filter(Boolean),
  };
}

// ---- Contratos Administrativos ----

export interface ContratoFilters {
  search?: string;
  tipoObjeto?: string;
  modalidade?: string;
  contratoOuAta?: string;
  ano?: number;
  vencimentoAte?: number; // dias
  vigencia?: "vigentes" | "vencidos" | "todos"; // filtro de vigência
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDir?: "asc" | "desc";
}

export async function listContratos(filters: ContratoFilters = {}) {
  const db = await getDb();
  if (!db) return { data: [], total: 0 };

  const {
    search,
    tipoObjeto,
    modalidade,
    contratoOuAta,
    ano,
    vencimentoAte,
    vigencia = "vigentes", // padrão: mostrar vigentes primeiro
    page = 1,
    pageSize = 20,
    sortBy = "terminoVigencia",
    sortDir = "asc",
  } = filters;

  const conditions = [];

  if (search) {
    // Remove pontuação do CNPJ para busca limpa
    const searchClean = search.replace(/[.\-\/]/g, '');
    conditions.push(
      or(
        ilike(contratos.empresa, `%${search}%`),
        ilike(contratos.nomeEmpresa, `%${search}%`),
        ilike(contratos.cnpjEmpresa, `%${search}%`),
        sql`REPLACE(REPLACE(REPLACE(${contratos.cnpjEmpresa}, '.', ''), '-', ''), '/', '') LIKE ${`%${searchClean}%`}`,
        ilike(contratos.objetoEspecifico, `%${search}%`),
        ilike(contratos.processoSei, `%${search}%`),
        ilike(contratos.modalidade, `%${search}%`)
      )
    );
  }
  if (tipoObjeto && tipoObjeto !== "all") conditions.push(ilike(contratos.tipoObjeto, `%${tipoObjeto}%`));
  if (modalidade && modalidade !== "all") conditions.push(ilike(contratos.modalidade, `%${modalidade}%`));
  if (contratoOuAta && contratoOuAta !== "all") conditions.push(eq(contratos.contratoOuAta, contratoOuAta));
  if (ano) conditions.push(eq(contratos.ano, ano));
  if (vencimentoAte) {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + vencimentoAte);
    conditions.push(
      and(
        isNotNull(contratos.terminoVigencia),
        lte(contratos.terminoVigencia, futureDate)
      )
    );
  }
  // Filtro de vigência: vigentes (terminoVigencia >= CURDATE()), vencidos (< CURDATE()), todos
  if (vigencia === "vigentes") {
    conditions.push(
      or(
        isNull(contratos.terminoVigencia),
        gte(contratos.terminoVigencia, sql`CURDATE()`)
      )
    );
  } else if (vigencia === "vencidos") {
    conditions.push(
      and(
        isNotNull(contratos.terminoVigencia),
        lt(contratos.terminoVigencia, sql`CURDATE()`)
      )
    );
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const validSortCols: Record<string, any> = {
    id: contratos.id,
    empresa: contratos.empresa,
    objetoEspecifico: contratos.objetoEspecifico,
    valor: contratos.valor,
    inicioContrato: contratos.inicioContrato,
    terminoVigencia: contratos.terminoVigencia,
    ano: contratos.ano,
  };
  const sortCol = validSortCols[sortBy] ?? contratos.id;
  const orderFn = sortDir === "desc" ? desc : asc;

  const [totalResult, data] = await Promise.all([
    db.select({ count: count() }).from(contratos).where(where),
    db.select().from(contratos).where(where).orderBy(orderFn(sortCol)).limit(pageSize).offset((page - 1) * pageSize),
  ]);

  return { data, total: totalResult[0]?.count ?? 0 };
}

export async function getContrato(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(contratos).where(eq(contratos.id, id)).limit(1);
  return result[0] ?? null;
}

export async function getContratosDashboardStats() {
  const db = await getDb();
  if (!db) return null;

  const [totals] = await db.select({
    totalContratos: count(),
    valorTotal: sql<number>`SUM(${contratos.valor})`,
  }).from(contratos);

  const porTipoObjeto = await db
    .select({ tipoObjeto: contratos.tipoObjeto, total: count(), valor: sql<number>`SUM(${contratos.valor})` })
    .from(contratos)
    .where(isNotNull(contratos.tipoObjeto))
    .groupBy(contratos.tipoObjeto)
    .orderBy(desc(count()));

  const porAno = await db
    .select({ ano: contratos.ano, total: count(), valor: sql<number>`SUM(${contratos.valor})` })
    .from(contratos)
    .where(isNotNull(contratos.ano))
    .groupBy(contratos.ano)
    .orderBy(asc(contratos.ano));

  const porTipo = await db
    .select({ contratoOuAta: contratos.contratoOuAta, total: count() })
    .from(contratos)
    .groupBy(contratos.contratoOuAta)
    .orderBy(desc(count()));

  // Alertas: contratos vencendo em até 90 dias
  const hoje = new Date();
  const em90dias = new Date();
  em90dias.setDate(hoje.getDate() + 90);

  const alertas = await db
    .select()
    .from(contratos)
    .where(
      and(
        isNotNull(contratos.terminoVigencia),
        lte(contratos.terminoVigencia, em90dias)
      )
    )
    .orderBy(asc(contratos.terminoVigencia))
    .limit(50);

  return { totals, porTipoObjeto, porAno, porTipo, alertas };
}

export async function getContratoFilterOptions() {
  const db = await getDb();
  if (!db) return { tiposObjeto: [], anos: [], tiposInstrumento: [] };

  const [tiposObjeto, anos] = await Promise.all([
    db.selectDistinct({ value: contratos.tipoObjeto }).from(contratos).where(isNotNull(contratos.tipoObjeto)).orderBy(asc(contratos.tipoObjeto)),
    db.selectDistinct({ value: contratos.ano }).from(contratos).where(isNotNull(contratos.ano)).orderBy(asc(contratos.ano)),
  ]);

  return {
    tiposObjeto: tiposObjeto.map((r) => r.value).filter(Boolean) as string[],
    anos: anos.map((r) => r.value).filter(Boolean) as number[],
  };
}

export async function upsertContratos(rows: (typeof contratos.$inferInsert)[]): Promise<UpsertResult> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");

  let inserted = 0;
  let updated = 0;
  let unchanged = 0;
  let errors = 0;

  const BATCH = 50;
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH);
    for (const row of batch) {
      try {
        const key = row.processoSei?.trim();
        const anoRow = row.ano;
        if (!key) {
          await db.insert(contratos).values(row);
          inserted++;
          continue;
        }
        const existing = await db
          .select({ id: contratos.id })
          .from(contratos)
          .where(and(eq(contratos.processoSei, key), anoRow ? eq(contratos.ano, anoRow) : undefined))
          .limit(1);

        if (existing.length === 0) {
          await db.insert(contratos).values(row);
          inserted++;
        } else {
          await db.update(contratos).set(row).where(eq(contratos.id, existing[0].id));
          updated++;
        }
      } catch {
        errors++;
      }
    }
  }

  return { inserted, updated, unchanged, errors };
}

// ============================================================
// INSCRIÇÕES COMAS
// ============================================================
// inscricoesComas already imported above

export async function listInscricoesComas(params: {
  search?: string;
  tipoInscricao?: string;
  statusManutencao?: string;
  sas?: string;
  proximaManutencao?: number;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDir?: "asc" | "desc";
} = {}) {
  const db = await getDb();
  if (!db) return { data: [], total: 0 };

  const { search, tipoInscricao, statusManutencao, sas, proximaManutencao,
    page = 1, pageSize = 20 } = params;

  const conditions: ReturnType<typeof and>[] = [];
  if (search) {
    const term = `%${search}%`;
    conditions.push(
      or(
        like(inscricoesComas.nome, term),
        like(inscricoesComas.cnpj, term),
        like(inscricoesComas.descricao, term),
        like(inscricoesComas.inscricao, term),
        like(inscricoesComas.sas, term),
      )!
    );
  }
  if (tipoInscricao) conditions.push(eq(inscricoesComas.tipoInscricao, tipoInscricao));
  if (statusManutencao) conditions.push(eq(inscricoesComas.statusManutencao, statusManutencao));
  if (sas) conditions.push(like(inscricoesComas.sas, `%${sas}%`));
  if (proximaManutencao) conditions.push(eq(inscricoesComas.proximaManutencao, proximaManutencao));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [data, countResult] = await Promise.all([
    db.select().from(inscricoesComas)
      .where(where)
      .orderBy(asc(inscricoesComas.nome))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ count: count() }).from(inscricoesComas).where(where),
  ]);

  return { data, total: Number(countResult[0]?.count ?? 0) };
}

export async function getInscricaoComas(id: number) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(inscricoesComas).where(eq(inscricoesComas.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function getComasDashboardStats() {
  const db = await getDb();
  if (!db) return null;

  const [totals, porTipo, porStatusManut, alertas] = await Promise.all([
    db.select({ total: count() }).from(inscricoesComas),
    db.select({ tipoInscricao: inscricoesComas.tipoInscricao, total: count() })
      .from(inscricoesComas)
      .groupBy(inscricoesComas.tipoInscricao)
      .orderBy(desc(count())),
    db.select({ statusManutencao: inscricoesComas.statusManutencao, total: count() })
      .from(inscricoesComas)
      .groupBy(inscricoesComas.statusManutencao)
      .orderBy(desc(count())),
    db.select({
      id: inscricoesComas.id,
      nome: inscricoesComas.nome,
      descricao: inscricoesComas.descricao,
      statusManutencao: inscricoesComas.statusManutencao,
      proximaManutencao: inscricoesComas.proximaManutencao,
      sas: inscricoesComas.sas,
    })
      .from(inscricoesComas)
      .where(
        or(
          eq(inscricoesComas.statusManutencao, "IRREGULAR"),
          and(
            lte(inscricoesComas.proximaManutencao, new Date().getFullYear()),
            eq(inscricoesComas.statusManutencao, "REGULAR"),
          )
        )!
      )
      .orderBy(asc(inscricoesComas.proximaManutencao))
      .limit(50),
  ]);

  return {
    totals: { total: Number(totals[0]?.total ?? 0) },
    porTipo: porTipo.map(r => ({ tipoInscricao: r.tipoInscricao, total: Number(r.total) })),
    porStatusManut: porStatusManut.map(r => ({ statusManutencao: r.statusManutencao, total: Number(r.total) })),
    alertas,
  };
}

export async function getComasFilterOptions() {
  const db = await getDb();
  if (!db) return { tiposInscricao: [], sasList: [], anosManutencao: [] };

  const [tipos, sasList, anos] = await Promise.all([
    db.selectDistinct({ v: inscricoesComas.tipoInscricao }).from(inscricoesComas)
      .where(isNotNull(inscricoesComas.tipoInscricao)).orderBy(asc(inscricoesComas.tipoInscricao)),
    db.selectDistinct({ v: inscricoesComas.sas }).from(inscricoesComas)
      .where(isNotNull(inscricoesComas.sas)).orderBy(asc(inscricoesComas.sas)),
    db.selectDistinct({ v: inscricoesComas.proximaManutencao }).from(inscricoesComas)
      .where(isNotNull(inscricoesComas.proximaManutencao)).orderBy(asc(inscricoesComas.proximaManutencao)),
  ]);

  return {
    tiposInscricao: tipos.map(r => r.v).filter(Boolean) as string[],
    sasList: sasList.map(r => r.v).filter(Boolean) as string[],
    anosManutencao: anos.map(r => r.v).filter(Boolean) as number[],
  };
}

export async function upsertInscricoesComas(rows: InsertInscricaoComas[]) {
  const db = await getDb();
  if (!db) return { inserted: 0, updated: 0, errors: 0 };

  let inserted = 0, updated = 0, errors = 0;
  for (const row of rows) {
    if (!row.inscricao) continue;
    try {
      const existing = await db.select({ id: inscricoesComas.id })
        .from(inscricoesComas)
        .where(eq(inscricoesComas.inscricao, row.inscricao))
        .limit(1);
      if (existing.length === 0) {
        await db.insert(inscricoesComas).values(row);
        inserted++;
      } else {
        await db.update(inscricoesComas).set(row).where(eq(inscricoesComas.id, existing[0].id));
        updated++;
      }
    } catch {
      errors++;
    }
  }
  return { inserted, updated, errors };
}

// ---- Histórico de Importações e Rollback ----

export async function criarSnapshotServicos(
  nomeArquivo: string,
  mesReferencia: string,
  importadoPor: string
): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");

  // Capturar totais antes da importação
  const [totaisAntes] = await db.select({
    total: count(),
    repasse: sql<number>`COALESCE(SUM(${servicos.totalRepasse}), 0)`,
    vagas: sql<number>`COALESCE(SUM(${servicos.totalVagasHomologadas}), 0)`,
  }).from(servicos);

  // Criar registro de histórico primeiro (sem snapshotId ainda)
  const [hist] = await db.insert(importacaoHistorico).values({
    tipo: "servicos",
    mesReferencia,
    nomeArquivo,
    importadoPor,
    servicosAntes: Number(totaisAntes.total),
    repasseAntes: Number(totaisAntes.repasse),
    vagasAntes: Number(totaisAntes.vagas),
  });
  const historicoId = (hist as any).insertId as number;

  // Capturar snapshot completo dos dados atuais
  const todosServicos = await db.select().from(servicos);
  await db.insert(importacaoSnapshot).values({
    historicoId,
    dados: todosServicos as any,
  });

  // Atualizar histórico com snapshotId
  const [snap] = await db.select({ id: importacaoSnapshot.id })
    .from(importacaoSnapshot)
    .where(eq(importacaoSnapshot.historicoId, historicoId))
    .limit(1);
  await db.update(importacaoHistorico)
    .set({ snapshotId: snap.id })
    .where(eq(importacaoHistorico.id, historicoId));

  return historicoId;
}

export async function finalizarHistoricoImportacao(
  historicoId: number,
  resultado: { inseridos: number; atualizados: number; removidos?: number; errors?: number }
): Promise<void> {
  const db = await getDb();
  if (!db) return;

  const [totaisDepois] = await db.select({
    total: count(),
    repasse: sql<number>`COALESCE(SUM(${servicos.totalRepasse}), 0)`,
    vagas: sql<number>`COALESCE(SUM(${servicos.totalVagasHomologadas}), 0)`,
  }).from(servicos);

  await db.update(importacaoHistorico).set({
    inseridos: resultado.inseridos,
    atualizados: resultado.atualizados,
    removidos: resultado.removidos ?? 0,
    totalRegistros: Number(totaisDepois.total),
    repasseDepois: Number(totaisDepois.repasse),
    vagasDepois: Number(totaisDepois.vagas),
    servicosDepois: Number(totaisDepois.total),
  }).where(eq(importacaoHistorico.id, historicoId));
}

export async function saveDiffImportacao(historicoId: number, diffs: ServicoDiff[]): Promise<void> {
  const db = await getDb();
  if (!db || diffs.length === 0) return;
  const BATCH = 100;
  for (let i = 0; i < diffs.length; i += BATCH) {
    const batch = diffs.slice(i, i + BATCH).map((d) => ({
      historicoId,
      processoAtual: d.processoAtual || 'sem-processo',
      nomeServico: d.nomeServico,
      osc: d.osc,
      tipoAlteracao: d.tipoAlteracao,
      camposAlterados: d.camposAlterados as any,
    }));
    await db.insert(importacaoDiff).values(batch);
  }
}

export async function listDiffImportacao(historicoId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(importacaoDiff)
    .where(eq(importacaoDiff.historicoId, historicoId))
    .orderBy(asc(importacaoDiff.tipoAlteracao), asc(importacaoDiff.nomeServico));
}

export async function listImportacaoHistorico() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(importacaoHistorico)
    .orderBy(desc(importacaoHistorico.createdAt))
    .limit(50);
}

export async function restaurarSnapshotServicos(historicoId: number): Promise<{ restaurados: number }> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");

  // Buscar snapshot
  const [snap] = await db.select()
    .from(importacaoSnapshot)
    .where(eq(importacaoSnapshot.historicoId, historicoId))
    .limit(1);

  if (!snap) throw new Error("Snapshot não encontrado para esta importação.");

  const dadosAntigos = snap.dados as any[];
  if (!Array.isArray(dadosAntigos) || dadosAntigos.length === 0) {
    throw new Error("Snapshot vazio ou inválido.");
  }

  // Limpar tabela atual e restaurar snapshot
  await db.delete(servicos);
  const BATCH = 50;
  for (let i = 0; i < dadosAntigos.length; i += BATCH) {
    const batch = dadosAntigos.slice(i, i + BATCH).map((r: any) => ({
      ...r,
      inicioVigencia: r.inicioVigencia ? new Date(r.inicioVigencia) : null,
      terminoVigencia: r.terminoVigencia ? new Date(r.terminoVigencia) : null,
      createdAt: r.createdAt ? new Date(r.createdAt) : new Date(),
      updatedAt: r.updatedAt ? new Date(r.updatedAt) : new Date(),
    }));
    await db.insert(servicos).values(batch);
  }

  return { restaurados: dadosAntigos.length };
}
