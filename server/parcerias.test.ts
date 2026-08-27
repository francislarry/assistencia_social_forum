import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock do banco de dados
vi.mock("./db", () => ({
  listServicos: vi.fn().mockResolvedValue({ data: [], total: 0 }),
  getServico: vi.fn().mockResolvedValue(null),
  getServicoByProcesso: vi.fn().mockResolvedValue(null),
  createServico: vi.fn().mockResolvedValue({ id: 1 }),
  updateServico: vi.fn().mockResolvedValue(undefined),
  deleteServico: vi.fn().mockResolvedValue(undefined),
  getDashboardStats: vi.fn().mockResolvedValue({
    totals: { totalServicos: 10, totalVagas: 100, totalVagasNoite: 20, totalRepasse: 50000 },
    porRegiao: [],
    porProtecao: [],
    porTipologia: [],
    porSas: [],
    alertas: [],
  }),
  getFilterOptions: vi.fn().mockResolvedValue({
    regioes: ["LESTE 1", "LESTE 2"],
    sasList: ["SAS PENHA", "SAS MOOCA"],
    redeProtecao: ["BÁSICA", "ESPECIAL - ALTA"],
    tipologias: ["SAICA", "CDI"],
    tipoCelebracao: ["TERMO DE COLABORAÇÃO"],
  }),
  listGestores: vi.fn().mockResolvedValue({ data: [], total: 0 }),
  getGestorByProcesso: vi.fn().mockResolvedValue(null),
  listObsMes: vi.fn().mockResolvedValue([]),
  listNotasMes: vi.fn().mockResolvedValue([]),
  createNotaMes: vi.fn().mockResolvedValue(undefined),
  deleteNotaMes: vi.fn().mockResolvedValue(undefined),
  listFiltrosSalvos: vi.fn().mockResolvedValue([]),
  createFiltroSalvo: vi.fn().mockResolvedValue(undefined),
  deleteFiltroSalvo: vi.fn().mockResolvedValue(undefined),
  bulkInsertServicos: vi.fn().mockResolvedValue({ inserted: 5 }),
  arquivarServicosAusentesDaListaAtual: vi.fn().mockResolvedValue(0),
  upsertGestores: vi.fn().mockResolvedValue({ inserted: 0, updated: 0, unchanged: 0, errors: 0 }),
  substituirObsMes: vi.fn().mockResolvedValue(0),
  upsertUser: vi.fn().mockResolvedValue(undefined),
  getUserByOpenId: vi.fn().mockResolvedValue(undefined),
}));

function makeCtx(user?: TrpcContext["user"]): TrpcContext {
  return {
    user: user ?? null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

const adminUser: NonNullable<TrpcContext["user"]> = {
  id: 1,
  openId: "admin-open-id",
  name: "Admin",
  email: "admin@test.com",
  loginMethod: "manus",
  role: "admin",
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
};

describe("dashboard.stats", () => {
  it("retorna estatísticas para usuário não autenticado", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.dashboard.stats();
    expect(result).toBeDefined();
    expect(result.totals).toBeDefined();
    expect(result.alertas).toBeInstanceOf(Array);
  });
});

describe("servicos.list", () => {
  it("lista serviços com paginação padrão", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.servicos.list({});
    expect(result).toBeDefined();
    expect(result.data).toBeInstanceOf(Array);
    expect(result.total).toBeGreaterThanOrEqual(0);
  });

  it("aceita filtros opcionais", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.servicos.list({
      regiao: "LESTE 1",
      sas: "SAS PENHA",
      page: 1,
      pageSize: 10,
    });
    expect(result).toBeDefined();
  });

  it("não entrega endereço de tipologia sigilosa para consulta pública", async () => {
    const db = await import("./db");
    vi.mocked(db.listServicos).mockResolvedValueOnce({
      data: [{
        id: 99,
        processoAtual: "6024.2026.0000000-0",
        tipologia: "SERVIÇO DE ACOLHIMENTO INSTITUCIONAL PARA CRIANÇAS E ADOLESCENTES - SAICA",
        enderecoServico: "Dado que não pode ser público",
      }] as any,
      total: 1,
    });
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.servicos.list({});
    expect(result.data[0]?.enderecoServico).toBeNull();
  });

  it("mantém o endereço na consulta de administrador", async () => {
    const db = await import("./db");
    vi.mocked(db.listServicos).mockResolvedValueOnce({
      data: [{
        id: 99,
        processoAtual: "6024.2026.0000000-0",
        tipologia: "SERVIÇO DE ACOLHIMENTO INSTITUCIONAL PARA CRIANÇAS E ADOLESCENTES - SAICA",
        enderecoServico: "Dado administrativo preservado",
      }] as any,
      total: 1,
    });
    const caller = appRouter.createCaller(makeCtx(adminUser));
    const result = await caller.servicos.list({});
    expect(result.data[0]?.enderecoServico).toBe("Dado administrativo preservado");
  });
});

describe("servicos.filterOptions", () => {
  it("retorna opções de filtro", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.servicos.filterOptions();
    expect(result.regioes).toBeInstanceOf(Array);
    expect(result.sasList).toBeInstanceOf(Array);
    expect(result.tipologias).toBeInstanceOf(Array);
  });
});

describe("servicos.create (protectedProcedure)", () => {
  it("cria serviço quando autenticado", async () => {
    const caller = appRouter.createCaller(makeCtx(adminUser));
    const result = await caller.servicos.create({ osc: "OSC Teste", regiao: "LESTE 1" });
    expect(result).toBeDefined();
  });

  it("rejeita criação sem autenticação", async () => {
    const caller = appRouter.createCaller(makeCtx());
    await expect(caller.servicos.create({ osc: "OSC Teste" })).rejects.toThrow();
  });
});

describe("notasMes", () => {
  it("lista notas sem autenticação", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.notasMes.list();
    expect(result).toBeInstanceOf(Array);
  });

  it("cria nota quando autenticado", async () => {
    const caller = appRouter.createCaller(makeCtx(adminUser));
    await expect(caller.notasMes.create({ texto: "Observação de teste" })).resolves.not.toThrow();
  });

  it("rejeita criação de nota sem autenticação", async () => {
    const caller = appRouter.createCaller(makeCtx());
    await expect(caller.notasMes.create({ texto: "Teste" })).rejects.toThrow();
  });
});

describe("filtros.list (protectedProcedure)", () => {
  it("lista filtros quando autenticado", async () => {
    const caller = appRouter.createCaller(makeCtx(adminUser));
    const result = await caller.filtros.list();
    expect(result).toBeInstanceOf(Array);
  });

  it("rejeita listagem sem autenticação", async () => {
    const caller = appRouter.createCaller(makeCtx());
    await expect(caller.filtros.list()).rejects.toThrow();
  });
});

describe("auth.logout", () => {
  it("realiza logout com sucesso", async () => {
    const caller = appRouter.createCaller(makeCtx(adminUser));
    const result = await caller.auth.logout();
    expect(result.success).toBe(true);
  });
});
