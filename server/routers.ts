import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import {
  bulkInsertServicos,
  createFiltroSalvo,
  createServico,
  deleteFiltroSalvo,
  deleteServico,
  getDashboardStats,
  getFilterOptions,
  getGestorByProcesso,
  getServico,
  getServicoByProcesso,
  listFiltrosSalvos,
  listGestores,
  listObsMes,
  listNotasMes,
  createNotaMes,
  deleteNotaMes,
  listServicos,
  updateServico,
  listUsers,
  updateUserRole,
  upsertServicos,
  criarSnapshotServicos,
  arquivarServicosAusentesDaListaAtual,
  finalizarHistoricoImportacao,
  saveDiffImportacao,
  listDiffImportacao,
  listImportacaoHistorico,
  restaurarSnapshotServicos,
  listContratos,
  getContrato,
  getContratosDashboardStats,
  getContratoFilterOptions,
  upsertContratos,
  upsertGestores,
  substituirObsMes,
  listInscricoesComas,
  getInscricaoComas,
  getComasDashboardStats,
  getComasFilterOptions,
  upsertInscricoesComas,
} from "./db";
import { protegerEnderecoNaResposta, temEnderecoSigiloso } from "./privacidade";

// Procedure exclusiva para administradores
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Acesso restrito a administradores." });
  }
  return next({ ctx });
});

const ServicoInput = z.object({
  regiao: z.string().nullable().optional(),
  redeProtecao: z.string().nullable().optional(),
  sas: z.string().nullable().optional(),
  historico: z.string().nullable().optional(),
  numeroEdital: z.string().nullable().optional(),
  termoColaboracao: z.string().nullable().optional(),
  tipoCelebracao: z.string().nullable().optional(),
  processoAtual: z.string().nullable().optional(),
  osc: z.string().nullable().optional(),
  cnpj: z.string().nullable().optional(),
  tipologia: z.string().nullable().optional(),
  modalidade: z.string().nullable().optional(),
  totalVagasHomologadas: z.number().nullable().optional(),
  vagasDia: z.number().nullable().optional(),
  vagasAcolhimentoNoite: z.number().nullable().optional(),
  nomeFantasia: z.string().nullable().optional(),
  tipoImovel: z.string().nullable().optional(),
  enderecoServico: z.string().nullable().optional(),
  distritoInstalacao: z.string().nullable().optional(),
  inicioVigencia: z.date().nullable().optional(),
  terminoVigencia: z.date().nullable().optional(),
  tempoRestante: z.string().nullable().optional(),
  observacao: z.string().nullable().optional(),
  planilhaReferencial: z.number().nullable().optional(),
  aluguelOsc: z.number().nullable().optional(),
  iptuOsc: z.number().nullable().optional(),
  totalRepasse: z.number().nullable().optional(),
  dotacao: z.string().nullable().optional(),
});

const BulkServicoRow = z.object({
  regiao: z.string().nullish(),
  redeProtecao: z.string().nullish(),
  sas: z.string().nullish(),
  historico: z.string().nullish(),
  numeroEdital: z.string().nullish(),
  termoColaboracao: z.string().nullish(),
  tipoCelebracao: z.string().nullish(),
  processoAtual: z.string().nullish(),
  osc: z.string().nullish(),
  cnpj: z.string().nullish(),
  tipologia: z.string().nullish(),
  modalidade: z.string().nullish(),
  totalVagasHomologadas: z.number().nullish(),
  vagasDia: z.number().nullish(),
  vagasAcolhimentoNoite: z.number().nullish(),
  nomeFantasia: z.string().nullish(),
  tipoImovel: z.string().nullish(),
  enderecoServico: z.string().nullish(),
  distritoInstalacao: z.string().nullish(),
  inicioVigencia: z.date().nullish(),
  terminoVigencia: z.date().nullish(),
  tempoRestante: z.string().nullish(),
  observacao: z.string().nullish(),
  planilhaReferencial: z.number().nullish(),
  aluguelOsc: z.number().nullish(),
  iptuOsc: z.number().nullish(),
  totalRepasse: z.number().nullish(),
  dotacao: z.string().nullish(),
});

const BulkGestorRow = z.object({
  sas: z.string().nullish(),
  termoColaboracao: z.string().nullish(),
  processoAtual: z.string().nullish(),
  organizacao: z.string().nullish(),
  cnpj: z.string().nullish(),
  emailOsc: z.string().nullish(),
  representanteLegal: z.string().nullish(),
  enderecoOsc: z.string().nullish(),
  tipoServico: z.string().nullish(),
  modalidade: z.string().nullish(),
  enderecoServico: z.string().nullish(),
  distritoInstalacao: z.string().nullish(),
  gestorParceria: z.string().nullish(),
  suplente: z.string().nullish(),
});

const BulkObsMesRow = z.object({
  sasUnidade: z.string().nullish(),
  tc: z.string().nullish(),
  processo: z.string().nullish(),
  organizacao: z.string().nullish(),
  tipologia: z.string().nullish(),
  modalidade: z.string().nullish(),
  vagas: z.number().nullish(),
  nomeFantasia: z.string().nullish(),
  observacao: z.string().nullish(),
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ---- Serviços ----
  servicos: router({
    list: publicProcedure
      .input(
        z.object({
          search: z.string().optional(),
          regiao: z.string().optional(),
          sas: z.string().optional(),
          redeProtecao: z.string().optional(),
          tipologia: z.string().optional(),
          osc: z.string().optional(),
          tipoCelebracao: z.string().optional(),
          cnpj: z.string().optional(),
          vencimentoAte: z.number().optional(),
          status: z.enum(["ativo", "vencido"]).optional(),
          page: z.number().default(1),
          pageSize: z.number().default(20),
          sortBy: z.string().default("id"),
          sortDir: z.enum(["asc", "desc"]).default("asc"),
        })
      )
      .query(async ({ input, ctx }) => {
        const resultado = await listServicos(input);
        const isAdmin = ctx.user?.role === "admin";
        return {
          ...resultado,
          data: resultado.data.map((servico) => protegerEnderecoNaResposta(servico, isAdmin)),
        };
      }),

    get: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input, ctx }) => {
        const s = await getServico(input.id);
        if (!s) throw new TRPCError({ code: "NOT_FOUND" });
        return protegerEnderecoNaResposta(s, ctx.user?.role === "admin");
      }),

    create: adminProcedure
      .input(ServicoInput)
      .mutation(async ({ input }) => {
        await createServico(input as any);
        return { success: true };
      }),

    update: adminProcedure
      .input(z.object({ id: z.number(), data: ServicoInput }))
      .mutation(async ({ input }) => {
        await updateServico(input.id, input.data as any);
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await deleteServico(input.id);
        return { success: true };
      }),

    bulkImport: adminProcedure
      .input(z.object({ rows: z.array(BulkServicoRow) }))
      .mutation(async ({ input }) => {
        const inserted = await bulkInsertServicos(input.rows as any);
        return { inserted };
      }),

    upsertImport: adminProcedure
      .input(z.object({
        rows: z.array(BulkServicoRow),
        gestores: z.array(BulkGestorRow).optional(),
        observacoes: z.array(BulkObsMesRow).optional(),
        nomeArquivo: z.string().optional(),
        mesReferencia: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const nomeArquivo = input.nomeArquivo ?? "planilha.xlsx";
        const mesReferencia = input.mesReferencia ?? new Date().toISOString().slice(0, 7);
        const importadoPor = ctx.user.name ?? ctx.user.email ?? "admin";
        // Salvar snapshot antes de importar
        const historicoId = await criarSnapshotServicos(nomeArquivo, mesReferencia, importadoPor);
        // Executar importação
        const result = await upsertServicos(input.rows as any);
        // Só arquiva registros ausentes quando a atualização dos serviços não gerou erros.
        const processosAtuais = input.rows
          .map((row) => row.processoAtual?.trim())
          .filter((processo): processo is string => Boolean(processo));
        const arquivados = result.errors === 0
          ? await arquivarServicosAusentesDaListaAtual(processosAtuais)
          : 0;
        const gestores = input.gestores
          ? await upsertGestores(input.gestores as any)
          : undefined;
        const observacoesAtualizadas = input.observacoes
          ? await substituirObsMes(input.observacoes as any)
          : undefined;
        // Salvar diff campo a campo
        await saveDiffImportacao(historicoId, result.diffs);
        // Registrar totais depois
        await finalizarHistoricoImportacao(historicoId, {
          inseridos: result.inserted,
          atualizados: result.updated,
          removidos: arquivados,
        });
        return { ...result, arquivados, gestores, observacoesAtualizadas, historicoId };
      }),
    historico: adminProcedure.query(() => listImportacaoHistorico()),
    diff: adminProcedure
      .input(z.object({ historicoId: z.number() }))
      .query(({ input }) => listDiffImportacao(input.historicoId)),
    sigilososSemSas: adminProcedure.query(async () => {
      const result = await listServicos({ sas: 'SIGILOSO', page: 1, pageSize: 500 });
      return result;
    }),
    atualizarSasServico: adminProcedure
      .input(z.object({ id: z.number(), sas: z.string().min(1), regiao: z.string().optional() }))
      .mutation(async ({ input }) => {
        const { updateServico } = await import('./db');
        await updateServico(input.id, { sas: input.sas, regiao: input.regiao ?? null });
        return { ok: true };
      }),
    restaurar: adminProcedure
      .input(z.object({ historicoId: z.number() }))
      .mutation(async ({ input }) => {
        return restaurarSnapshotServicos(input.historicoId);
      }),

    filterOptions: publicProcedure.query(() => getFilterOptions()),

    gestorByProcesso: publicProcedure
      .input(z.object({ processoAtual: z.string() }))
      .query(async ({ input, ctx }) => {
        const gestor = await getGestorByProcesso(input.processoAtual);
        if (!gestor) return null;
        const servico = await getServicoByProcesso(input.processoAtual);
        if (ctx.user?.role === "admin" || !temEnderecoSigiloso(servico?.tipologia)) return gestor;
        return { ...gestor, enderecoServico: null };
      }),
  }),

  // ---- Dashboard ----
  dashboard: router({
    stats: publicProcedure.query(() => getDashboardStats()),
  }),

  // ---- Gestores ----
  gestores: router({
    list: publicProcedure
      .input(z.object({ page: z.number().default(1), pageSize: z.number().default(20), search: z.string().optional() }))
      .query(({ input }) => listGestores(input.page, input.pageSize, input.search)),
  }),

  // ---- Obs do Mês (estruturado) ----
  obsMes: router({
    list: publicProcedure.query(async () => listObsMes()),
  }),
  // ---- Notas Livres do Mês ----
  notasMes: router({
    list: publicProcedure.query(async () => listNotasMes()),
    create: adminProcedure
      .input(z.object({ titulo: z.string().nullable().optional(), texto: z.string().min(1) }))
      .mutation(({ ctx, input }) => createNotaMes(input.titulo ?? null, input.texto, ctx.user.name ?? ctx.user.email ?? "Usuário")),
    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ input }) => deleteNotaMes(input.id)),
  }),

  // ---- Usuários (gerenciamento) ----
  usuarios: router({
    list: adminProcedure.query(() => listUsers()),
    updateRole: adminProcedure
      .input(z.object({ userId: z.number(), role: z.enum(["admin", "user"]) }))
      .mutation(async ({ input, ctx }) => {
        // Impede que o admin remova a própria permissão
        if (input.userId === ctx.user.id && input.role !== "admin") {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Você não pode remover seu próprio papel de administrador." });
        }
        await updateUserRole(input.userId, input.role);
        return { success: true };
      }),
  }),

  // ---- Filtros Salvos ----
  filtros: router({
    list: protectedProcedure.query(({ ctx }) => listFiltrosSalvos(ctx.user.id)),
    create: adminProcedure
      .input(z.object({ nome: z.string().min(1), filtros: z.record(z.string(), z.any()) }))
      .mutation(({ ctx, input }) => createFiltroSalvo(ctx.user.id, input.nome, input.filtros)),
    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ ctx, input }) => deleteFiltroSalvo(input.id, ctx.user.id)),
  }),
  // ---- Contratos Administrativos ----
  contratos: router({
    list: publicProcedure
      .input(z.object({
        search: z.string().optional(),
        tipoObjeto: z.string().optional(),
        modalidade: z.string().optional(),
        contratoOuAta: z.string().optional(),
        ano: z.number().optional(),
        vencimentoAte: z.number().optional(),
        vigencia: z.enum(["vigentes", "vencidos", "todos"]).optional(),
        page: z.number().default(1),
        pageSize: z.number().default(20),
        sortBy: z.string().optional(),
        sortDir: z.enum(["asc", "desc"]).optional(),
      }))
      .query(({ input }) => listContratos(input)),
    get: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(({ input }) => getContrato(input.id)),
    dashboardStats: publicProcedure.query(() => getContratosDashboardStats()),
    filterOptions: publicProcedure.query(() => getContratoFilterOptions()),
    importar: adminProcedure
      .input(z.object({
        rows: z.array(z.object({
          processoSei: z.string().nullable().optional(),
          empresa: z.string().nullable().optional(),
          objetoEspecifico: z.string().nullable().optional(),
          objetoDetalhado: z.string().nullable().optional(),
          tipoObjeto: z.string().nullable().optional(),
          instrumento: z.string().nullable().optional(),
          modalidade: z.string().nullable().optional(),
          contratoOuAta: z.string().nullable().optional(),
          inicioContrato: z.date().nullable().optional(),
          terminoVigencia: z.date().nullable().optional(),
          valor: z.number().nullable().optional(),
          dotacao: z.string().nullable().optional(),
          ano: z.number().nullable().optional(),
        }))
      }))
      .mutation(({ input }) => upsertContratos(input.rows as any)),
  }),
  // ---- Inscrições COMAS ----
  comas: router({
    list: publicProcedure
      .input(z.object({
        search: z.string().optional(),
        tipoInscricao: z.string().optional(),
        statusManutencao: z.string().optional(),
        sas: z.string().optional(),
        proximaManutencao: z.number().optional(),
        page: z.number().default(1),
        pageSize: z.number().default(20),
      }))
      .query(({ input }) => listInscricoesComas(input)),
    get: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(({ input }) => getInscricaoComas(input.id)),
    dashboardStats: publicProcedure.query(() => getComasDashboardStats()),
    filterOptions: publicProcedure.query(() => getComasFilterOptions()),
    importar: adminProcedure
      .input(z.object({
        rows: z.array(z.object({
          inscricao: z.string(),
          tipoInscricao: z.string().nullable().optional(),
          status: z.string().nullable().optional(),
          nome: z.string().nullable().optional(),
          cnpj: z.string().nullable().optional(),
          cnpjFilial: z.string().nullable().optional(),
          descricao: z.string().nullable().optional(),
          sas: z.string().nullable().optional(),
          resolucaoInscricao: z.string().nullable().optional(),
          resolucaoAlteracao: z.string().nullable().optional(),
          resolucaoManutencoes: z.string().nullable().optional(),
          statusManutencao: z.string().nullable().optional(),
          proximaManutencao: z.number().nullable().optional(),
          historicoEntrega: z.string().nullable().optional(),
          enderecoSede: z.string().nullable().optional(),
          enderecoFilial: z.string().nullable().optional(),
          email: z.string().nullable().optional(),
        }))
      }))
      .mutation(({ input }) => upsertInscricoesComas(input.rows as any)),
  }),
});
export type AppRouter = typeof appRouter;
