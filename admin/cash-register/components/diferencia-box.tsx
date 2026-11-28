import {
  IconTile,
  type IconName,
  type Tone,
  useTone,
} from "@/components/ui/design";
import { useThemeColors } from "@/components/ui/kit";
import { Radius, Spacing } from "@/constants/theme";
import { Text, View } from "react-native";

import { etiquetaDiferencia, tipoDiferencia } from "../cierre";

const TONO: Record<ReturnType<typeof tipoDiferencia>, Tone> = {
  cuadrada: "success",
  sobrante: "warning",
  faltante: "error",
};
const ICONO: Record<ReturnType<typeof tipoDiferencia>, IconName> = {
  cuadrada: "check-circle",
  sobrante: "trending-up",
  faltante: "trending-down",
};

/** Tono de una diferencia de arqueo: verde si cuadra, ámbar si sobra, rojo si falta. */
export function tonoDiferencia(diferencia: number): Tone {
  return TONO[tipoDiferencia(diferencia)];
}

/**
 * Resultado del arqueo destacado con su color: "Diferencia" y debajo la etiqueta
 * ("Caja cuadrada", "Faltante $20.000"…).
 */
export function DiferenciaBox({
  diferencia,
  label = "Diferencia",
}: {
  diferencia: number;
  label?: string;
}) {
  const c = useThemeColors();
  const tipo = tipoDiferencia(diferencia);
  const t = useTone(TONO[tipo]);
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.md,
        padding: Spacing.md,
        borderRadius: Radius.md,
        backgroundColor: t.bg,
      }}
    >
      <IconTile icon={ICONO[tipo]} tone={TONO[tipo]} size={40} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text
          style={{ color: c.textSecondary, fontSize: 13, fontWeight: "600" }}
        >
          {label}
        </Text>
        <Text
          style={{
            color: t.fg,
            fontSize: 20,
            fontWeight: "800",
            letterSpacing: -0.3,
          }}
        >
          {etiquetaDiferencia(diferencia)}
        </Text>
      </View>
    </View>
  );
}
