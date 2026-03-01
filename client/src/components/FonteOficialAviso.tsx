import { Info } from "lucide-react";

/**
 * Aviso discreto de fonte oficial para uso nos dashboards.
 * Informa que os dados são baseados em fontes oficiais mas podem estar desatualizados.
 */
export function FonteOficialAviso() {
  return (
    <div className="flex items-start gap-2 rounded-md border border-border/50 bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
      <Info className="h-3.5 w-3.5 mt-0.5 shrink-0 text-muted-foreground/70" />
      <span>
        As informações exibidas são baseadas em dados oficiais disponibilizados pelos órgãos responsáveis, mas podem
        não refletir atualizações recentes.{" "}
        <strong className="font-medium text-foreground/60">
          Recomendamos sempre verificar os dados diretamente nas fontes de origem
        </strong>{" "}
        (Prefeitura de São Paulo / SMADS) antes de utilizá-los para fins formais.
      </span>
    </div>
  );
}
