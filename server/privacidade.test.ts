import { describe, expect, it } from "vitest";
import { protegerEnderecoNaResposta, temEnderecoSigiloso } from "./privacidade";

describe("proteção de endereço sigiloso", () => {
  const saica = {
    tipologia: "SERVIÇO DE ACOLHIMENTO INSTITUCIONAL PARA CRIANÇAS E ADOLESCENTES - SAICA",
    enderecoServico: "Dado restrito",
  };

  it("reconhece todas as tipologias protegidas pela regra institucional", () => {
    expect(temEnderecoSigiloso(saica.tipologia)).toBe(true);
    expect(temEnderecoSigiloso("Casa de Passagem para Mulheres Vítimas de Violência Doméstica e Familiar (CPMSV)")).toBe(true);
    expect(temEnderecoSigiloso("Centro de Acolhida para Mulheres em Situação de Violência")).toBe(true);
    expect(temEnderecoSigiloso("Serviço de Proteção Social às Crianças e Adolescentes Vítimas de Violência - SPSCAVV")).toBe(true);
    expect(temEnderecoSigiloso("Centro Dia para Idosos")).toBe(false);
  });

  it("omite o endereço para consulta pública sem alterar outros campos", () => {
    expect(protegerEnderecoNaResposta(saica, false)).toEqual({
      ...saica,
      enderecoServico: null,
    });
  });

  it("preserva o endereço histórico para administradores", () => {
    expect(protegerEnderecoNaResposta(saica, true)).toEqual(saica);
  });
});
