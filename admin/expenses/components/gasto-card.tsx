import { Badge, IconTile } from "@/components/ui/design";
import { ActionButton, useThemeColors } from "@/components/ui/kit";
import { Radius, Spacing, cardElevationShadow } from "@/constants/theme";
import { formatCurrency } from "@/core/format";
import { MaterialIcons } from "@expo/vector-icons";
import { Text, View } from "react-native";

/**
 * Tarjeta de un gasto: concepto, monto, fecha, categoría y método (si se conocen) y,
 * según los permisos, las acciones de editar y eliminar.
 */
export function GastoCard({
  concepto,
  monto,
  fecha,
  categoria,
  metodo,
  observaciones,
  busy,
  onEditar,
  onEliminar,
}: {
  concepto: string;
  monto: number;
  fecha: string;
  categoria?: string;
  metodo?: string;
  observaciones?: string;
  busy: boolean;
  onEditar?: () => void;
  onEliminar?: () => void;
}) {
  const c = useThemeColors();
  const montoTxt = formatCurrency(monto);
  return (
    <View
      style={[
        cardElevationShadow(),
        {
          backgroundColor: c.card,
          borderRadius: Radius.lg,
          borderWidth: 1,
          borderColor: c.cardBorder,
          padding: Spacing.md + 2,
          gap: Spacing.md,
        },
      ]}
    >
      <View
        accessible
        accessibilityLabel={`${concepto} · ${montoTxt} · ${fecha}`}
        style={{ flexDirection: "row", alignItems: "center", gap: 12 }}
      >
        <IconTile icon="receipt-long" tone="warning" size={42} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text
            style={{ color: c.text, fontSize: 16, fontWeight: "700" }}
            numberOfLines={2}
          >
            {concepto}
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <MaterialIcons name="event" size={14} color={c.textMuted} />
            <Text style={{ color: c.textSecondary, fontSize: 13 }}>
              {fecha}
            </Text>
            {metodo ? (
              <Text
                style={{ color: c.textMuted, fontSize: 13 }}
              >{` · ${metodo}`}</Text>
            ) : null}
          </View>
          {categoria ? <Badge label={categoria} tone="info" /> : null}
        </View>
        <Text style={{ color: c.text, fontSize: 17, fontWeight: "800" }}>
          {montoTxt}
        </Text>
      </View>
      {observaciones ? (
        <Text style={{ color: c.textSecondary, fontSize: 13, lineHeight: 19 }}>
          {observaciones}
        </Text>
      ) : null}
      {onEditar || onEliminar ? (
        <View style={{ flexDirection: "row", gap: Spacing.sm }}>
          {onEditar ? (
            <View style={{ flex: 1 }}>
              <ActionButton label="Editar" onPress={onEditar} disabled={busy} />
            </View>
          ) : null}
          {onEliminar ? (
            <View style={{ flex: 1 }}>
              <ActionButton
                label="Eliminar"
                variant="danger"
                onPress={onEliminar}
                disabled={busy}
              />
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
