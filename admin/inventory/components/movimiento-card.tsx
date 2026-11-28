import { formatFechaHora } from "@/admin/cash-register/adapters";
import { Badge, IconTile, type IconName, type Tone, useTone } from "@/components/ui/design";
import { useThemeColors } from "@/components/ui/kit";
import { Radius, Spacing, cardElevationShadow } from "@/constants/theme";
import { Text, View } from "react-native";

import { TIPO_LABEL, cantidadConSigno, type Movimiento, type TipoMovimiento } from "../adapters";

/** Icono y tono por tipo: entradas en verde, salidas en rojo, ajustes en ámbar. */
const ESTILO: Record<TipoMovimiento, { icon: IconName; tone: Tone }> = {
  entrada: { icon: "south-west", tone: "success" },
  devolucion: { icon: "assignment-return", tone: "success" },
  salida: { icon: "north-east", tone: "error" },
  venta: { icon: "point-of-sale", tone: "error" },
  ajuste: { icon: "tune", tone: "warning" },
  transferencia: { icon: "sync-alt", tone: "info" },
};

export function MovimientoCard({
  m,
  usuarioActualId,
}: {
  m: Movimiento;
  usuarioActualId: string | null;
}) {
  const c = useThemeColors();
  const estilo = ESTILO[m.tipo] ?? { icon: "swap-vert", tone: "neutral" };
  const t = useTone(estilo.tone);
  const usuario =
    m.usuarioNombre ?? (m.usuarioId && m.usuarioId === usuarioActualId ? "Tú" : null);
  const destino =
    m.tipo === "transferencia" && m.almacenDestinoNombre
      ? ` → ${m.almacenDestinoNombre}`
      : "";
  return (
    <View
      style={[
        cardElevationShadow(),
        {
          flexDirection: "row",
          gap: 12,
          padding: Spacing.md + 2,
          borderRadius: Radius.lg,
          borderWidth: 1,
          borderColor: c.cardBorder,
          backgroundColor: c.card,
        },
      ]}
    >
      <IconTile icon={estilo.icon} tone={estilo.tone} size={42} />
      <View style={{ flex: 1, gap: 3 }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
          <Text style={{ flex: 1, color: c.text, fontSize: 16, fontWeight: "700" }} numberOfLines={2}>
            {m.productoNombre}
          </Text>
          <Text style={{ color: t.fg, fontSize: 17, fontWeight: "800" }}>{cantidadConSigno(m)}</Text>
        </View>
        <Text style={{ color: c.textSecondary, fontSize: 13 }}>
          {`${m.almacenNombre ?? "Almacén"}${destino} · ${m.cantidadAnterior} → ${m.cantidadNueva}`}
        </Text>
        {destino && m.cantidadAnteriorDestino != null && m.cantidadNuevaDestino != null ? (
          <Text style={{ color: c.textSecondary, fontSize: 13 }}>
            {`Destino: ${m.cantidadAnteriorDestino} → ${m.cantidadNuevaDestino}`}
          </Text>
        ) : null}
        {m.observaciones ? (
          <Text style={{ color: c.text, fontSize: 14, lineHeight: 19 }}>{m.observaciones}</Text>
        ) : null}
        {m.referenciaNumero ? (
          <Text style={{ color: c.textSecondary, fontSize: 13 }}>{`Referencia ${m.referenciaNumero}`}</Text>
        ) : null}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4, flexWrap: "wrap" }}>
          <Badge label={TIPO_LABEL[m.tipo] ?? m.tipo} tone={estilo.tone} />
          <Text style={{ color: c.textMuted, fontSize: 12, flexShrink: 1 }}>
            {`${formatFechaHora(m.createdAt)}${usuario ? ` · ${usuario}` : ""}`}
          </Text>
        </View>
      </View>
    </View>
  );
}
