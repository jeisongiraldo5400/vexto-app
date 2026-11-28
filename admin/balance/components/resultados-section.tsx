import { Divider, InfoRow, SectionCard } from "@/components/ui/design";
import { Spacing } from "@/constants/theme";
import { View } from "react-native";

import { formatMoney, formatPct, type BalanceGeneral } from "../adapters";
import { Nota } from "./nota";

export function avisoSinCosto(n: number): string {
  return `${n} ${n === 1 ? "producto vendido no tiene" : "productos vendidos no tienen"} costo registrado; la utilidad aparece mayor de lo real.`;
}

/** Estado de resultados: de las ventas brutas a la utilidad neta. */
export function ResultadosSection({ balance: b }: { balance: BalanceGeneral }) {
  const r = b.resultados;
  const sinCosto = b.ventas.productosVendidosSinCosto;
  return (
    <SectionCard title="Estado de resultados" icon="assessment">
      <InfoRow label="Ventas brutas" value={formatMoney(r.ventasBrutas)} />
      <InfoRow label="− Devoluciones" value={formatMoney(r.devoluciones)} tone="error" />
      <InfoRow label="= Ventas netas" value={formatMoney(r.ventasNetas)} bold />
      <InfoRow label="− Costo de ventas" value={formatMoney(r.costoVentas)} tone="error" />
      <InfoRow
        label={`= Utilidad bruta (${formatPct(r.margenBruto)})`}
        value={formatMoney(r.utilidadBruta)}
        bold
      />
      <InfoRow label="− Gastos" value={formatMoney(r.gastos)} tone="error" />
      {b.gastosPorCategoria.length > 0 ? (
        <View style={{ gap: Spacing.xs, paddingLeft: Spacing.md }}>
          {b.gastosPorCategoria.map((g) => (
            <InfoRow
              key={g.categoria}
              label={`${g.categoria} (${g.cantidad})`}
              value={formatMoney(g.total)}
            />
          ))}
        </View>
      ) : null}
      <Divider />
      <InfoRow
        label="= Utilidad neta"
        value={formatMoney(r.utilidadNeta)}
        tone={r.utilidadNeta < 0 ? "error" : "success"}
        big
      />
      {sinCosto > 0 ? <Nota tone="warning">{avisoSinCosto(sinCosto)}</Nota> : null}
    </SectionCard>
  );
}
