import { IconTile, type IconName, type Tone } from "@/components/ui/design";
import { useThemeColors } from "@/components/ui/kit";
import { Radius, Spacing, cardElevationShadow } from "@/constants/theme";
import { Text, View } from "react-native";

export type Stat = { label: string; value: string; icon: IconName; tone: Tone };

/** Fila de indicadores pequeños (productos, bajo mínimo, agotados). */
export function StatTiles({ stats }: { stats: Stat[] }) {
  const c = useThemeColors();
  return (
    <View style={{ flexDirection: "row", gap: Spacing.sm }}>
      {stats.map((s) => (
        <View
          key={s.label}
          accessible
          accessibilityLabel={`${s.label}: ${s.value}`}
          style={[
            cardElevationShadow(),
            {
              flex: 1,
              backgroundColor: c.card,
              borderRadius: Radius.lg,
              borderWidth: 1,
              borderColor: c.cardBorder,
              padding: Spacing.md,
              gap: 6,
            },
          ]}
        >
          <IconTile icon={s.icon} tone={s.tone} size={28} />
          <Text style={{ color: c.text, fontSize: 20, fontWeight: "800", letterSpacing: -0.4 }}>{s.value}</Text>
          <Text style={{ color: c.textSecondary, fontSize: 12, fontWeight: "600" }} numberOfLines={1}>
            {s.label}
          </Text>
        </View>
      ))}
    </View>
  );
}
