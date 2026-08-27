type RegistroComTipologia = {
  tipologia?: string | null;
  enderecoServico?: string | null;
};

/**
 * Identifica as tipologias cujo endereço deve ser restrito ao perfil administrativo.
 * A regra reflete as definições já adotadas na interface do painel.
 */
export function temEnderecoSigiloso(tipologia?: string | null): boolean {
  const texto = tipologia?.toLocaleUpperCase("pt-BR") ?? "";
  return (
    texto.includes("SAICA") ||
    texto.includes("CASA DE PASSAGEM PARA MULHERES") ||
    texto.includes("CPMSV") ||
    texto.includes("CENTRO DE ACOLHIDA PARA MULHERES EM SITUA") ||
    texto.includes("SPSCAVV") ||
    texto.includes("SERVIÇO DE PROTEÇÃO SOCIAL ÀS CRIANÇAS E ADOLESCENTES VÍTIMAS")
  );
}

/**
 * Remove o endereço da resposta para perfis públicos, sem alterar o registro no banco.
 * Administradores continuam recebendo a informação histórica completa.
 */
export function protegerEnderecoNaResposta<T extends RegistroComTipologia>(
  registro: T,
  isAdmin: boolean
): T {
  if (isAdmin || !temEnderecoSigiloso(registro.tipologia)) return registro;
  return { ...registro, enderecoServico: null };
}
