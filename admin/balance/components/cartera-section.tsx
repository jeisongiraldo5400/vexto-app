import { Divider, InfoRow, SectionCard } from "@/components/ui/design";

import { formatMoney, type BalanceGeneral } from "../adapters";

/** Lo que le deben al negocio hoy (no depende del periodo). */
export function CarteraSection({ balance: b }: { balance: BalanceGeneral }) {
  const c = b.cartera;
  return (
    <SectionCard title="Cartera" icon="credit-score">
      <InfoRow label="Créditos activos" value={String(c.creditosActivos)} />
      <InfoRow label="Clientes con deuda" value={String(c.clientesConDeuda)} />
      <InfoRow label="Saldo de créditos" value={formatMoney(c.saldoCreditos)} bold />
      <InfoRow
        label="Vencido"
        value={formatMoney(c.saldoVencido)}
        tone={c.saldoVencido > 0 ? "warning" : undefined}
        bold={c.saldoVencido > 0}
      />
      <Divider />
      <InfoRow label="Separados activos" value={String(c.separadosActivos)} />
      <InfoRow label="Saldo de separados" value={formatMoney(c.saldoSeparados)} bold />
    </SectionCard>
  );
}
