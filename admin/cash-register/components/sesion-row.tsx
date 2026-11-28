import { Badge, IconTile, type Tone } from "@/components/ui/design";
import { useThemeColors } from "@/components/ui/kit";
import {
  Radius,
  Spacing,
  TouchTarget,
  cardElevationShadow,
} from "@/constants/theme";
import { formatCurrency } from "@/core/format";
import { MaterialIcons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

import {
  ESTADO_CAJA_LABEL,
  formatFechaHora,
  type CajaSesion,
} from "../adapters";
import { etiquetaDiferencia } from "../cierre";
import { CajaPrincipalBadge } from "./caja-principal-badge";
import { tonoDiferencia } from "./diferencia-box";

const TONO_ESTADO: Record<string, Tone> = {
  ABIERTA: "success",
  CERRADA: "brand",
  REVISADA: "info",
};

/**
 * Fila del historial de cajas: cajero, estado, fechas, base/contado y, si cerró con
 * diferencia, la insignia con el faltante o sobrante.
 */
export function SesionRow({
  sesion: s,
  onPress,
}: {
  sesion: CajaSesion;
  onPress: () => void;
}) {
  const c = useThemeColors();
  const abierta = s.estado === "ABIERTA";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Caja de ${s.usuarioNombre ?? "cajero"} del ${formatFechaHora(s.abiertaAt)}`}
      onPress={onPress}
      style={({ pressed }) => [
        cardElevationShadow(),
        {
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          minHeight: TouchTarget + 20,
          padding: Spacing.md + 2,
          borderRadius: Radius.lg,
          borderWidth: 1,
          borderColor: c.cardBorder,
          backgroundColor: pressed ? c.tintMuted : c.card,
        },
      ]}
    >
      <IconTile
        icon={abierta ? "lock-open" : "point-of-sale"}
        tone={TONO_ESTADO[s.estado] ?? "neutral"}
        size={42}
      />
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text
            style={{
              flexShrink: 1,
              color: c.text,
              fontSize: 16,
              fontWeight: "700",
            }}
            numberOfLines={1}
          >
            {s.usuarioNombre ?? "Cajero"}
          </Text>
          <Badge
            label={ESTADO_CAJA_LABEL[s.estado] ?? s.estado}
            tone={TONO_ESTADO[s.estado] ?? "neutral"}
          />
          {s.esPrincipal ? <CajaPrincipalBadge /> : null}
        </View>
        <Text style={{ color: c.textSecondary, fontSize: 13 }}>
          {`Apertura ${formatFechaHora(s.abiertaAt)}` +
            (s.cerradaAt ? ` · Cierre ${formatFechaHora(s.cerradaAt)}` : "")}
        </Text>
        <Text style={{ color: c.textMuted, fontSize: 12 }}>
          {`Base ${formatCurrency(s.baseInicial)}` +
            (s.efectivoContado != null
              ? ` · Contado ${formatCurrency(s.efectivoContado)}`
              : "")}
        </Text>
        {s.diferencia != null ? (
          <Badge
            label={etiquetaDiferencia(s.diferencia)}
            tone={tonoDiferencia(s.diferencia)}
          />
        ) : null}
      </View>
      <MaterialIcons name="chevron-right" size={22} color={c.textMuted} />
    </Pressable>
  );
}
