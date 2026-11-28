import { HeroCard, HeroLine } from "@/components/ui/design";
import { formatDateLabel } from "@/core/format";

import { formatMoney, formatPct, type BalanceGeneral } from "../adapters";

export function BalanceHero({ balance: b }: { balance: BalanceGeneral }) {
  const { desde, hasta } = b.periodo;
  const periodo =
    desde === hasta ? formatDateLabel(desde) : `${formatDateLabel(desde)} – ${formatDateLabel(hasta)}`;
  return (
    <HeroCard
      eyebrow={periodo}
      title="Utilidad neta"
      amount={formatMoney(b.resultados.utilidadNeta)}
      badge={`Margen ${formatPct(b.resultados.margenNeto)}`}
      tone={b.resultados.utilidadNeta < 0 ? "error" : "brand"}
    >
      <HeroLine icon="trending-up">{`Ventas netas: ${formatMoney(b.resultados.ventasNetas)}`}</HeroLine>
      <HeroLine icon="swap-vert">{`Flujo neto: ${formatMoney(b.flujo.neto)}`}</HeroLine>
    </HeroCard>
  );
}
