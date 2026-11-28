import { Divider, SectionCard } from "@/components/ui/design";
import { Line } from "@/components/ui/kit";
import { Spacing } from "@/constants/theme";
import { formatCurrency } from "@/core/format";
import { View } from "react-native";

import type { CreditoDetalle } from "../adapters";

/** Productos de la venta a crédito (sin IVA). */
export function CreditoItems({
  items,
}: {
  items: NonNullable<CreditoDetalle["items"]>;
}) {
  if (items.length === 0) return null;
  return (
    <SectionCard title="Productos" icon="shopping-bag">
      {items.map((i, idx) => (
        <View key={`${i.productoId}-${idx}`} style={{ gap: Spacing.md }}>
          {idx > 0 ? <Divider /> : null}
          <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Line bold>{i.productoNombre}</Line>
              <Line tone="secondary">
                {`${i.cantidad} × ${formatCurrency(Number(i.precioUnitario))}`}
              </Line>
            </View>
            <Line bold>
              {formatCurrency(Number(i.precioUnitario) * Number(i.cantidad))}
            </Line>
          </View>
        </View>
      ))}
    </SectionCard>
  );
}
