import { useTone, type IconName } from "@/components/ui/design";
import { Radius, Spacing } from "@/constants/theme";
import { MaterialIcons } from "@expo/vector-icons";
import { Text, View } from "react-native";

/** Aviso corto dentro de una sección (advertencias y aclaraciones). */
export function Nota({
  children,
  tone = "info",
  icon,
}: {
  children: string;
  tone?: "warning" | "info" | "neutral";
  icon?: IconName;
}) {
  const t = useTone(tone);
  return (
    <View
      style={{
        flexDirection: "row",
        gap: Spacing.sm,
        alignItems: "flex-start",
        padding: Spacing.md,
        borderRadius: Radius.md,
        backgroundColor: t.bg,
      }}
    >
      <MaterialIcons
        name={icon ?? (tone === "warning" ? "warning-amber" : "info-outline")}
        size={18}
        color={t.fg}
      />
      <Text style={{ flex: 1, color: t.fg, fontSize: 13, lineHeight: 18, fontWeight: "600" }}>
        {children}
      </Text>
    </View>
  );
}
