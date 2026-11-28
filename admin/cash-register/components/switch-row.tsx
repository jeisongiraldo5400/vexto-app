import type { IconName } from "@/components/ui/design";
import { useThemeColors } from "@/components/ui/kit";
import { Radius, Spacing } from "@/constants/theme";
import { MaterialIcons } from "@expo/vector-icons";
import { Switch, Text, View } from "react-native";

/** Fila con interruptor (opciones sí/no de los formularios de caja). */
export function SwitchRow({
  icon,
  label,
  hint,
  value,
  onChange,
}: {
  icon: IconName;
  /** También es la etiqueta accesible del interruptor. */
  label: string;
  hint?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const c = useThemeColors();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.sm,
        minHeight: 48,
        paddingHorizontal: Spacing.md,
        paddingVertical: hint ? Spacing.sm : 0,
        borderRadius: Radius.md,
        borderWidth: 1,
        borderColor: value ? c.tint : c.inputBorder,
        backgroundColor: c.inputBackground,
      }}
    >
      <MaterialIcons
        name={icon}
        size={20}
        color={value ? c.tint : c.textSecondary}
      />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: c.text, fontSize: 15, fontWeight: "500" }}>
          {label}
        </Text>
        {hint ? (
          <Text style={{ color: c.textSecondary, fontSize: 13, lineHeight: 18 }}>
            {hint}
          </Text>
        ) : null}
      </View>
      <Switch accessibilityLabel={label} value={value} onValueChange={onChange} />
    </View>
  );
}
