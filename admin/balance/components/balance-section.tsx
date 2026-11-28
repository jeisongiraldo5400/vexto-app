import { Divider, InfoRow, SectionCard } from "@/components/ui/design";
import { Line } from "@/components/ui/kit";

import { formatMoney, type BalanceGeneral } from "../adapters";
import { Nota } from "./nota";

/** Balance simplificado: activos − pasivos = patrimonio estimado. */
export function BalanceSection({ balance: b }: { balance: BalanceGeneral }) {
  const bal = b.balance;
  return (
    <SectionCard title="Balance simplificado" icon="balance">
      <Line bold>Activos</Line>
      {bal.activos.map((a) => (
        <InfoRow key={a.concepto} label={a.concepto} value={formatMoney(a.monto)} />
      ))}
      <InfoRow label="Total activos" value={formatMoney(bal.totalActivos)} bold />
      <Divider />
      <Line bold>Pasivos</Line>
      {bal.pasivos.map((p) => (
        <InfoRow key={p.concepto} label={p.concepto} value={formatMoney(p.monto)} />
      ))}
      <InfoRow label="Total pasivos" value={formatMoney(bal.totalPasivos)} bold />
      {bal.totalPasivos === 0 ? (
        <Line tone="secondary">Aún no se registran deudas con proveedores.</Line>
      ) : null}
      <Divider />
      <InfoRow
        label="Patrimonio estimado"
        value={formatMoney(bal.patrimonio)}
        tone={bal.patrimonio < 0 ? "error" : "success"}
        big
      />
      <Nota tone="neutral">Balance de gestión, no contable oficial.</Nota>
    </SectionCard>
  );
}
