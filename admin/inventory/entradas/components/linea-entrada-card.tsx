import { MontoInput } from "@/components/ui/monto-input";
import { useThemeColors } from "@/components/ui/kit";
import { Radius, Spacing, TouchTarget } from "@/constants/theme";
import { formatCurrency } from "@/core/format";
import { parseCantidad } from "@/core/utils/money";
import { MaterialIcons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";

import { MAX_CANTIDAD, subtotalLinea, type LineaEntrada } from "../adapters";

function IconoBoton({
  icon,
  label,
  onPress,
  disabled,
  tone = "tint",
}: {
  icon: ComponentProps<typeof MaterialIcons>["name"];
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: "tint" | "error";
}) {
  const c = useThemeColors();
  const color = tone === "error" ? c.error : c.tint;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => ({
        width: TouchTarget,
        height: TouchTarget,
        borderRadius: Radius.md,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: tone === "error" ? c.error + "14" : c.tintMuted,
        opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
      })}
    >
      <MaterialIcons name={icon} size={22} color={color} />
    </Pressable>
  );
}

/** Cantidad entera con botones − / + y campo editable. */
export function CantidadStepper({
  nombre,
  value,
  onChange,
}: {
  nombre: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const c = useThemeColors();
  const n = parseCantidad(value);
  const actual = Number.isFinite(n) ? n : 0;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <IconoBoton
        icon="remove"
        label={`Restar 1 a ${nombre}`}
        disabled={actual <= 1}
        onPress={() => onChange(String(Math.max(1, actual - 1)))}
      />
      <MontoInput
        integer
        accessibilityLabel={`Cantidad de ${nombre}`}
        placeholder="0"
        placeholderTextColor={c.textMuted}
        value={value}
        onChangeText={onChange}
        style={{
          width: 72,
          minHeight: TouchTarget,
          textAlign: "center",
          fontSize: 16,
          fontWeight: "700",
          color: c.text,
          borderWidth: 1,
          borderColor: c.inputBorder,
          backgroundColor: c.inputBackground,
          borderRadius: Radius.md,
        }}
      />
      <IconoBoton
        icon="add"
        label={`Sumar 1 a ${nombre}`}
        disabled={actual >= MAX_CANTIDAD}
        onPress={() => onChange(String(Math.min(MAX_CANTIDAD, actual + 1)))}
      />
    </View>
  );
}

/** Línea de la entrada: producto, cantidad, costo unitario (con `costos:ver`) y subtotal. */
export function LineaEntradaCard({
  linea,
  verCostos,
  onCantidad,
  onCosto,
  onQuitar,
}: {
  linea: LineaEntrada;
  verCostos: boolean;
  onCantidad: (v: string) => void;
  onCosto: (v: string) => void;
  onQuitar: () => void;
}) {
  const c = useThemeColors();
  return (
    <View
      style={{
        gap: Spacing.sm,
        padding: Spacing.md,
        borderRadius: Radius.md,
        borderWidth: 1,
        borderColor: c.cardBorder,
        backgroundColor: c.background,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: Spacing.sm }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: c.text, fontSize: 15, fontWeight: "700" }} numberOfLines={2}>
            {linea.nombre}
          </Text>
          {linea.codigo ? (
            <Text style={{ color: c.textSecondary, fontSize: 13 }}>{`Código ${linea.codigo}`}</Text>
          ) : null}
        </View>
        <IconoBoton icon="delete-outline" tone="error" label={`Quitar ${linea.nombre}`} onPress={onQuitar} />
      </View>
      <View style={{ flexDirection: "row", alignItems: "flex-end", flexWrap: "wrap", gap: Spacing.md }}>
        <View style={{ gap: 4 }}>
          <Text style={{ color: c.textSecondary, fontSize: 12, fontWeight: "600" }}>Cantidad</Text>
          <CantidadStepper nombre={linea.nombre} value={linea.cantidadTxt} onChange={onCantidad} />
        </View>
        {verCostos ? (
          <View style={{ flex: 1, minWidth: 120, gap: 4 }}>
            <Text style={{ color: c.textSecondary, fontSize: 12, fontWeight: "600" }}>Costo unitario</Text>
            <MontoInput
              accessibilityLabel={`Costo unitario de ${linea.nombre}`}
              placeholder="$ 0"
              placeholderTextColor={c.textMuted}
              value={linea.costoTxt}
              onChangeText={onCosto}
              style={{
                minHeight: TouchTarget,
                paddingHorizontal: 12,
                fontSize: 16,
                color: c.text,
                borderWidth: 1,
                borderColor: c.inputBorder,
                backgroundColor: c.inputBackground,
                borderRadius: Radius.md,
              }}
            />
          </View>
        ) : null}
      </View>
      {verCostos ? (
        <Text style={{ color: c.text, fontSize: 14, fontWeight: "700", textAlign: "right" }}>
          {`Subtotal ${formatCurrency(subtotalLinea(linea))}`}
        </Text>
      ) : null}
    </View>
  );
}
