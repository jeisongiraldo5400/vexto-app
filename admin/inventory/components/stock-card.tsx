import { Badge, IconTile, useTone } from "@/components/ui/design";
import { useThemeColors } from "@/components/ui/kit";
import { Radius, Spacing, cardElevationShadow } from "@/constants/theme";
import { formatNumber } from "@/core/format";
import { MaterialIcons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";

import type { StockItem } from "../adapters";
import { estadoStock } from "./stock-estado";

function MiniAction({
  icon,
  label,
  accessibilityLabel,
  onPress,
}: {
  icon: ComponentProps<typeof MaterialIcons>["name"];
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
}) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        minHeight: 36,
        paddingHorizontal: 12,
        borderRadius: Radius.pill,
        backgroundColor: pressed ? c.tintMuted : "transparent",
        borderWidth: 1,
        borderColor: c.cardBorder,
      })}
    >
      <MaterialIcons name={icon} size={16} color={c.tint} />
      <Text style={{ color: c.tint, fontWeight: "700", fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

/** Producto del almacén: disponible destacado, reservado/total y estado del stock. */
export function StockCard({
  item,
  onMover,
  onHistorial,
}: {
  item: StockItem;
  onMover?: () => void;
  onHistorial?: () => void;
}) {
  const c = useThemeColors();
  const estado = estadoStock(item);
  const t = useTone(estado.tone);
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
          gap: Spacing.sm + 2,
        },
      ]}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <IconTile icon="inventory-2" tone={estado.tone === "success" ? "brand" : estado.tone} size={42} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ color: c.text, fontSize: 16, fontWeight: "700" }} numberOfLines={2}>
            {item.nombre}
          </Text>
          {item.codigo ? (
            <Text style={{ color: c.textSecondary, fontSize: 13 }}>{`Cód. ${item.codigo}`}</Text>
          ) : null}
          <Text style={{ color: c.textMuted, fontSize: 12 }}>
            {`Reservado: ${formatNumber(item.reservada)} · Total: ${formatNumber(item.cantidad)}`}
          </Text>
        </View>
        <View style={{ alignItems: "flex-end", gap: 4 }}>
          <Text
            accessibilityLabel={`Disponible: ${formatNumber(item.disponible)}`}
            style={{ color: estado.tone === "success" ? c.text : t.fg, fontSize: 24, fontWeight: "800", letterSpacing: -0.5 }}
          >
            {formatNumber(item.disponible)}
          </Text>
          <Text style={{ color: c.textMuted, fontSize: 11, fontWeight: "600" }}>disponible</Text>
        </View>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <Badge label={estado.label} tone={estado.tone} />
        {item.bajo && item.stockMinimo != null ? (
          <Text style={{ color: c.textSecondary, fontSize: 12 }}>
            {`Mínimo ${formatNumber(item.stockMinimo)}`}
          </Text>
        ) : null}
        {item.sinRegistro ? (
          <Text style={{ color: c.textSecondary, fontSize: 12 }}>Sin stock registrado en este almacén.</Text>
        ) : null}
      </View>
      {onMover || onHistorial ? (
        <View style={{ flexDirection: "row", gap: 8, borderTopWidth: 1, borderTopColor: c.borderSubtle, paddingTop: 10 }}>
          {onMover ? (
            <MiniAction
              icon="swap-vert"
              label="Movimiento"
              accessibilityLabel={`Movimiento de ${item.nombre}`}
              onPress={onMover}
            />
          ) : null}
          {onHistorial ? (
            <MiniAction
              icon="history"
              label="Historial"
              accessibilityLabel={`Historial de ${item.nombre}`}
              onPress={onHistorial}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
