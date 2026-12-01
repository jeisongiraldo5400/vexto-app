import { Divider, InfoRow, SectionCard } from "@/components/ui/design";
import { useThemeColors } from "@/components/ui/kit";
import { formatCurrency, formatNumber } from "@/core/format";
import { Fragment } from "react";
import { Text, View } from "react-native";

import type { Entrada } from "../adapters";

/** Productos de la entrada: cantidad y, con `costos:ver`, costo unitario y subtotal. */
export function EntradaItemsSection({ entrada: e }: { entrada: Entrada }) {
  const c = useThemeColors();
  return (
    <SectionCard title={`Productos (${formatNumber(e.items.length)})`} icon="inventory-2">
      {e.items.map((i, idx) => (
        <Fragment key={i.id || i.productoId}>
          {idx > 0 ? <Divider /> : null}
          <View style={{ gap: 3 }}>
            <InfoRow
              label={i.productoNombre}
              value={i.subtotal !== null ? formatCurrency(i.subtotal) : `${formatNumber(i.cantidad)} u.`}
              bold
            />
            <Text style={{ color: c.textSecondary, fontSize: 13 }}>
              {[
                i.productoCodigo ? `Código ${i.productoCodigo}` : null,
                i.costoUnitario !== null
                  ? `${formatNumber(i.cantidad)} × ${formatCurrency(i.costoUnitario)}`
                  : null,
                i.costoAnterior !== null && i.costoUnitario !== null && i.costoAnterior !== i.costoUnitario
                  ? `antes ${formatCurrency(i.costoAnterior)}`
                  : null,
              ]
                .filter(Boolean)
                .join(" · ") || `${formatNumber(i.cantidad)} unidad(es)`}
            </Text>
          </View>
        </Fragment>
      ))}
      <Divider />
      <InfoRow label="Unidades" value={formatNumber(e.unidades)} />
      {e.total !== null ? <InfoRow label="Total" value={formatCurrency(e.total)} big /> : null}
    </SectionCard>
  );
}
