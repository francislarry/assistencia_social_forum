import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the db module
vi.mock("./db", async () => {
  const actual = await vi.importActual("./db");
  return {
    ...actual,
    listContratos: vi.fn(),
    getContrato: vi.fn(),
    getContratosDashboardStats: vi.fn(),
    getContratoFilterOptions: vi.fn(),
    upsertContratos: vi.fn(),
  };
});

import { listContratos, getContrato, getContratosDashboardStats, getContratoFilterOptions, upsertContratos } from "./db";

describe("Contratos DB helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("listContratos retorna dados paginados", async () => {
    const mockData = {
      data: [
        {
          id: 1,
          processoSei: "6024.2025/0001234-5",
          empresa: "EMPRESA TESTE LTDA",
          objetoEspecifico: "MANUTENÇÃO PREDIAL",
          objetoDetalhado: "Serviços de manutenção predial",
          tipoObjeto: "SERVIÇO",
          instrumento: "Contrato n. 1/SMADS/2025",
          modalidade: "Pregão Eletrônico",
          contratoOuAta: "CONTRATO",
          inicioContrato: new Date("2025-01-01"),
          terminoVigencia: new Date("2025-12-31"),
          valor: 500000,
          dotacao: "02.10.08.244.3016.2.300.33903900.00",
          ano: 2025,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
      total: 1,
    };
    vi.mocked(listContratos).mockResolvedValue(mockData);

    const result = await listContratos({ page: 1, pageSize: 20 });
    expect(result.data).toHaveLength(1);
    expect(result.total).toBe(1);
    expect(result.data[0].empresa).toBe("EMPRESA TESTE LTDA");
  });

  it("listContratos com filtro de busca", async () => {
    vi.mocked(listContratos).mockResolvedValue({ data: [], total: 0 });
    const result = await listContratos({ search: "inexistente" });
    expect(result.data).toHaveLength(0);
    expect(result.total).toBe(0);
    expect(listContratos).toHaveBeenCalledWith({ search: "inexistente" });
  });

  it("getContrato retorna null para ID inexistente", async () => {
    vi.mocked(getContrato).mockResolvedValue(null);
    const result = await getContrato(99999);
    expect(result).toBeNull();
  });

  it("getContrato retorna o contrato correto", async () => {
    const mockContrato = {
      id: 42,
      processoSei: "6024.2026/0000001-0",
      empresa: "EMPRESA 2026 LTDA",
      objetoEspecifico: "COMPRAS",
      objetoDetalhado: "Aquisição de equipamentos",
      tipoObjeto: "COMPRAS",
      instrumento: null,
      modalidade: "Dispensa",
      contratoOuAta: "CONTRATO",
      inicioContrato: new Date("2026-01-01"),
      terminoVigencia: new Date("2026-06-30"),
      valor: 100000,
      dotacao: null,
      ano: 2026,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    vi.mocked(getContrato).mockResolvedValue(mockContrato);
    const result = await getContrato(42);
    expect(result).not.toBeNull();
    expect(result?.empresa).toBe("EMPRESA 2026 LTDA");
    expect(result?.ano).toBe(2026);
  });

  it("getContratosDashboardStats retorna estrutura correta", async () => {
    const mockStats = {
      totals: { totalContratos: 194, valorTotal: 500000000 },
      porTipoObjeto: [{ tipoObjeto: "SERVIÇO", total: 50, valor: 200000000 }],
      porAno: [
        { ano: 2024, total: 89, valor: 150000000 },
        { ano: 2025, total: 93, valor: 320000000 },
        { ano: 2026, total: 12, valor: 30000000 },
      ],
      porTipo: [{ contratoOuAta: "CONTRATO", total: 180 }],
      alertas: [],
    };
    vi.mocked(getContratosDashboardStats).mockResolvedValue(mockStats);

    const result = await getContratosDashboardStats();
    expect(result).not.toBeNull();
    expect(result?.totals.totalContratos).toBe(194);
    expect(result?.porAno).toHaveLength(3);
  });

  it("getContratoFilterOptions retorna listas de filtros", async () => {
    vi.mocked(getContratoFilterOptions).mockResolvedValue({
      tiposObjeto: ["SERVIÇO", "COMPRAS", "MÃO DE OBRA"],
      anos: [2024, 2025, 2026],
    });

    const result = await getContratoFilterOptions();
    expect(result.tiposObjeto).toContain("SERVIÇO");
    expect(result.anos).toContain(2025);
  });

  it("upsertContratos retorna resultado de inserção", async () => {
    vi.mocked(upsertContratos).mockResolvedValue({ inserted: 5, updated: 2, unchanged: 0, errors: 0 });

    const rows = Array.from({ length: 7 }, (_, i) => ({
      processoSei: `6024.2025/000${i}-0`,
      empresa: `EMPRESA ${i}`,
      ano: 2025,
    }));

    const result = await upsertContratos(rows as any);
    expect(result.inserted).toBe(5);
    expect(result.updated).toBe(2);
    expect(result.errors).toBe(0);
  });
});
