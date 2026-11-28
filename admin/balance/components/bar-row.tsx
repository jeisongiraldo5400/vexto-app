import { useThemeColors } from "@/components/ui/kit";
import { Radius } from "@/constants/theme";
import { Text, View } from "react-native";

import { proporcion } from "../adapters";

/** Barra horizontal proporcional (sin librería de gráficos): etiqueta, barra y valor. */
export function BarRow({
  label,
  value,
  max,
  valueText,
}: {
  label: string;
  value: number;
  max: number;
  valueText: string;
}) {
  const c = useThemeColors();
  const pct = proporcion(value, max);
  return (
    <View
      style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
      accessibilityLabel={`${label}: ${valueText}`}
    >
      <Text style={{ width: 64, color: c.textSecondary, fontSize: 13 }} numberOfLines={1}>
        {label}
      </Text>
      <View
        style={{
          flex: 1,
          height: 10,
          borderRadius: Radius.pill,
          backgroundColor: c.borderSubtle,
          overflow: "hidden",
        }}
      >
        <View
          style={{
            width: `${pct}%`,
            height: "100%",
            borderRadius: Radius.pill,
            backgroundColor: c.tint,
          }}
        />
      </View>
      <Text
        style={{ minWidth: 86, textAlign: "right", color: c.text, fontSize: 13, fontWeight: "700" }}
      >
        {valueText}
      </Text>
    </View>
  );
}
