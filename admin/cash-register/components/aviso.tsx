import { type IconName, type Tone, useTone } from "@/components/ui/design";
import { useThemeColors } from "@/components/ui/kit";
import { Radius, Spacing } from "@/constants/theme";
import { MaterialIcons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

/**
 * Aviso destacado con el color de su tono (éxito, advertencia, error, info): un icono,
 * un título en negrita y, debajo, texto o contenido adicional.
 */
export function Aviso({
  tone,
  icon,
  title,
  children,
}: {
  tone: Tone;
  icon: IconName;
  title: string;
  children?: ReactNode;
}) {
  const t = useTone(tone);
  return (
    <View
      style={{
        flexDirection: "row",
        gap: Spacing.md,
        padding: Spacing.md + 2,
        borderRadius: Radius.lg,
        backgroundColor: t.bg,
        borderWidth: 1,
        borderColor: t.fg + "33",
      }}
    >
      <MaterialIcons
        name={icon}
        size={22}
        color={t.fg}
        style={{ marginTop: 1 }}
      />
      <View style={{ flex: 1, gap: 4 }}>
        <Text
          style={{
            color: t.fg,
            fontSize: 15,
            fontWeight: "700",
            lineHeight: 21,
          }}
        >
          {title}
        </Text>
        {children}
      </View>
    </View>
  );
}

/** Texto secundario para usar dentro de `Aviso`. */
export function AvisoTexto({ children }: { children: string }) {
  const c = useThemeColors();
  return (
    <Text style={{ color: c.textSecondary, fontSize: 14, lineHeight: 20 }}>
      {children}
    </Text>
  );
}
