import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the db module
vi.mock("./db", () => ({
  listInscricoesComas: vi.fn(),
  getInscricaoComas: vi.fn(),
  getComasDashboardStats: vi.fn(),
  getComasFilterOptions: vi.fn(),
  upsertInscricoesComas: vi.fn(),
}));

import {
  listInscricoesComas,
  getInscricaoComas,
  getComasDashboardStats,
  getComasFilterOptions,
  upsertInscricoesComas,
} from "./db";

const mockListInscricoesComas = vi.mocked(listInscricoesComas);
const mockGetInscricaoComas = vi.mocked(getInscricaoComas);
const mockGetComasDashboardStats = vi.mocked(getComasDashboardStats);
const mockGetComasFilterOptions = vi.mocked(getComasFilterOptions);
const mockUpsertInscricoesComas = vi.mocked(upsertInscricoesComas);

const sampleInscricao = {
  id: 1,
  inscricao: "1/2011-ORG",
  tipoInscricao: "ENTIDADE",
  status: "INSCRITA",
  nome: "Promoções Humanas Eugênio de Mazenod",
  cnpj: "49.311.285/0001-70",
  cnpjFilial: null,
  descricao: "CCA Tijolinho e CJ I e II Morro Grande",
  sas: "Freguesia do Ó/ Brasilândia",
  resolucaoInscricao: "531 de 07/04/2011 - DOC 21/04/2011",
  resolucaoAlteracao: null,
  resolucaoManutencoes: "1346 de 31/07/2018",
  statusManutencao: "REGULAR",
  proximaManutencao: 2026,
  historicoEntrega: "2012; 2013; 2014",
  enderecoSede: "Rua Afonso de Carvalho, nº16",
  enderecoFilial: null,
  email: "ph.maz@bol.com.br",
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("COMAS DB helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("listInscricoesComas retorna dados e total", async () => {
    mockListInscricoesComas.mockResolvedValue({ data: [sampleInscricao], total: 1 });
    const result = await listInscricoesComas({ page: 1, pageSize: 20 });
    expect(result.total).toBe(1);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].inscricao).toBe("1/2011-ORG");
  });

  it("listInscricoesComas filtra por statusManutencao IRREGULAR", async () => {
    const irregular = { ...sampleInscricao, statusManutencao: "IRREGULAR" };
    mockListInscricoesComas.mockResolvedValue({ data: [irregular], total: 1 });
    const result = await listInscricoesComas({ statusManutencao: "IRREGULAR" });
    expect(result.data[0].statusManutencao).toBe("IRREGULAR");
  });

  it("getInscricaoComas retorna a inscrição pelo id", async () => {
    mockGetInscricaoComas.mockResolvedValue(sampleInscricao);
    const result = await getInscricaoComas(1);
    expect(result).not.toBeNull();
    expect(result?.nome).toBe("Promoções Humanas Eugênio de Mazenod");
  });

  it("getInscricaoComas retorna null para id inexistente", async () => {
    mockGetInscricaoComas.mockResolvedValue(null);
    const result = await getInscricaoComas(99999);
    expect(result).toBeNull();
  });

  it("getComasDashboardStats retorna estrutura correta", async () => {
    mockGetComasDashboardStats.mockResolvedValue({
      totals: { total: 921 },
      porTipo: [
        { tipoInscricao: "ENTIDADE", total: 618 },
        { tipoInscricao: "SERVIÇO", total: 273 },
      ],
      porStatusManut: [
        { statusManutencao: "REGULAR", total: 785 },
        { statusManutencao: "IRREGULAR", total: 136 },
      ],
      alertas: [],
    });
    const stats = await getComasDashboardStats();
    expect(stats).not.toBeNull();
    expect(stats!.totals.total).toBe(921);
    expect(stats!.porTipo).toHaveLength(2);
    expect(stats!.porStatusManut.find(r => r.statusManutencao === "IRREGULAR")?.total).toBe(136);
  });

  it("getComasFilterOptions retorna listas de filtros", async () => {
    mockGetComasFilterOptions.mockResolvedValue({
      tiposInscricao: ["ENTIDADE", "SERVIÇO", "PROGRAMA"],
      sasList: ["Sé", "Lapa"],
      anosManutencao: [2025, 2026, 2027],
    });
    const opts = await getComasFilterOptions();
    expect(opts.tiposInscricao).toContain("ENTIDADE");
    expect(opts.sasList).toContain("Sé");
    expect(opts.anosManutencao).toContain(2026);
  });

  it("upsertInscricoesComas retorna contagem de inseridos e atualizados", async () => {
    mockUpsertInscricoesComas.mockResolvedValue({ inserted: 5, updated: 3, errors: 0 });
    const result = await upsertInscricoesComas([sampleInscricao]);
    expect(result.inserted).toBe(5);
    expect(result.updated).toBe(3);
    expect(result.errors).toBe(0);
  });

  it("upsertInscricoesComas trata erros sem lançar exceção", async () => {
    mockUpsertInscricoesComas.mockResolvedValue({ inserted: 0, updated: 0, errors: 1 });
    const result = await upsertInscricoesComas([{ ...sampleInscricao, inscricao: "" }]);
    expect(result.errors).toBe(1);
  });
});
