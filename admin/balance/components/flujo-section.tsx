import { Divider, InfoRow, SectionCard } from "@/components/ui/design";
import { Line } from "@/components/ui/kit";

import { formatMoney, type BalanceGeneral } from "../adapters";
import { Nota } from "./nota";

/** Flujo de caja por concepto: lo que entró y salió de verdad. */
export function FlujoSection({ balance: b }: { balance: BalanceGeneral }) {
  const { flujo } = b;
  const entradas = flujo.porConcepto.filter((x) => x.sentido === "entrada");
  const salidas = flujo.porConcepto.filter((x) => x.sentido === "salida");
  return (
    <SectionCard title="Flujo de caja" icon="swap-vert">
      <InfoRow label="Entradas" value={formatMoney(flujo.entradas)} tone="success" bold />
      {entradas.map((x) => (
        <InfoRow key={`e-${x.concepto}`} label={x.concepto} value={`+${formatMoney(x.monto)}`} tone="success" />
      ))}
      <Divider />
      <InfoRow label="Salidas" value={formatMoney(flujo.salidas)} tone="error" bold />
      {salidas.map((x) => (
        <InfoRow key={`s-${x.concepto}`} label={x.concepto} value={`−${formatMoney(x.monto)}`} tone="error" />
      ))}
      {flujo.porConcepto.length === 0 ? <Line tone="secondary">Sin movimientos de dinero.</Line> : null}
      <Divider />
      <InfoRow
        label="Flujo neto"
        value={formatMoney(flujo.neto)}
        tone={flujo.neto < 0 ? "error" : "success"}
        big
      />
      <Nota>
        Las compras salen de caja pero no son gasto: se vuelven inventario.
      </Nota>
    </SectionCard>
  );
}
