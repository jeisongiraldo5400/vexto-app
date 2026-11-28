import { Badge, Divider, SectionCard } from "@/components/ui/design";
import { Line } from "@/components/ui/kit";
import { Spacing } from "@/constants/theme";
import { formatCurrency } from "@/core/format";
import { View } from "react-native";

import type { DevolucionItem } from "../adapters";

/** Productos devueltos: nombre, cantidad × precio y subtotal. */
export function DevolucionItems({ items }: { items: DevolucionItem[] }) {
  const unidades = items.reduce((s, i) => s + i.cantidad, 0);
  return (
    <SectionCard
      title="Productos"
      icon="inventory-2"
      right={<Badge label={`${unidades} ${unidades === 1 ? "unidad" : "unidades"}`} tone="brand" />}
    >
      {items.length === 0 ? <Line tone="secondary">Sin productos.</Line> : null}
      {items.map((i, idx) => (
        <View key={`${i.productoId}-${idx}`} style={{ gap: Spacing.md }}>
          {idx > 0 ? <Divider /> : null}
          <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Line bold>{i.productoNombre ?? i.productoId}</Line>
              <Line tone="secondary">
                {i.precioUnitario != null
                  ? `${i.cantidad} × ${formatCurrency(i.precioUnitario)}`
                  : `${i.cantidad} ${i.cantidad === 1 ? "unidad" : "unidades"}`}
              </Line>
            </View>
            {i.precioUnitario != null ? (
              <Line bold>{formatCurrency(i.precioUnitario * i.cantidad)}</Line>
            ) : null}
          </View>
        </View>
      ))}
    </SectionCard>
  );
}
