import { Divider, InfoRow, SectionCard } from "@/components/ui/design";
import { formatNumber } from "@/core/format";

import { formatMoney, type BalanceGeneral } from "../adapters";
import { Nota } from "./nota";

/** Valor del inventario hoy (no depende del periodo). */
export function InventarioSection({ balance: b }: { balance: BalanceGeneral }) {
  const inv = b.inventario;
  return (
    <SectionCard title="Inventario" icon="inventory-2">
      <InfoRow label="Valor al costo" value={formatMoney(inv.valorCosto)} bold />
      <InfoRow label="Valor a precio de venta" value={formatMoney(inv.valorVenta)} />
      <InfoRow label="Ganancia potencial" value={formatMoney(inv.gananciaPotencial)} tone="success" />
      <Divider />
      <InfoRow label="Unidades en stock" value={formatNumber(inv.unidades)} />
      <InfoRow label="Productos con stock" value={String(inv.productosConStock)} />
      <InfoRow
        label="Productos agotados"
        value={String(inv.productosAgotados)}
        tone={inv.productosAgotados > 0 ? "warning" : undefined}
      />
      {inv.productosSinCosto > 0 ? (
        <Nota tone="warning">
          {`${inv.productosSinCosto} ${inv.productosSinCosto === 1 ? "producto con stock no tiene" : "productos con stock no tienen"} costo registrado; el valor al costo aparece menor de lo real.`}
        </Nota>
      ) : null}
    </SectionCard>
  );
}
