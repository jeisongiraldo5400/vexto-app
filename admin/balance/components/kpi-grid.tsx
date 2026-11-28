import { IconTile, type IconName, type Tone } from "@/components/ui/design";
import { useThemeColors } from "@/components/ui/kit";
import { Radius, Spacing, cardElevationShadow } from "@/constants/theme";
import { Text, View } from "react-native";

import { formatMoney, type BalanceGeneral } from "../adapters";

export function KpiTile({
  icon,
  tone = "brand",
  label,
  value,
}: {
  icon: IconName;
  tone?: Tone;
  label: string;
  value: string;
}) {
  const c = useThemeColors();
  return (
    <View
      style={[
        cardElevationShadow(),
        {
          flexBasis: "47%",
          flexGrow: 1,
          gap: Spacing.sm,
          padding: Spacing.md,
          borderRadius: Radius.lg,
          borderWidth: 1,
          borderColor: c.cardBorder,
          backgroundColor: c.card,
        },
      ]}
    >
      <IconTile icon={icon} tone={tone} size={34} />
      <Text style={{ color: c.textSecondary, fontSize: 12, fontWeight: "600" }} numberOfLines={2}>
        {label}
      </Text>
      <Text style={{ color: c.text, fontSize: 18, fontWeight: "800" }} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

/** Indicadores clave en cuadrícula de dos columnas. */
export function KpiGrid({ balance: b }: { balance: BalanceGeneral }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: Spacing.md }}>
      <KpiTile
        icon="point-of-sale"
        tone="success"
        label="Efectivo en cajas abiertas"
        value={formatMoney(b.cajas.efectivoCajasAbiertas)}
      />
      <KpiTile
        icon="credit-score"
        tone="warning"
        label="Cartera por cobrar"
        value={formatMoney(b.cartera.saldoCreditos + b.cartera.saldoSeparados)}
      />
      <KpiTile
        icon="inventory-2"
        tone="info"
        label="Inventario al costo"
        value={formatMoney(b.inventario.valorCosto)}
      />
      <KpiTile
        icon="receipt-long"
        tone="brand"
        label="Ticket promedio"
        value={formatMoney(b.ventas.ticketPromedio)}
      />
    </View>
  );
}
