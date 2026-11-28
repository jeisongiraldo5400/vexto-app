import type {
  ProductosMasVendidosData,
  VentasPorPeriodoData,
} from "@/admin/home/adapters/home.adapter";
import { IconTile, type IconName, type Tone } from "@/components/ui/design";
import { cardElevationShadow, Colors, Radius, Spacing } from "@/constants/theme";
import { formatCurrency, formatDateLabel, formatNumber } from "@/core/format";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { StyleSheet, Text, View } from "react-native";

function useC() {
  return Colors[useColorScheme() ?? "light"];
}

type StatTileProps = {
  icon: IconName;
  tone?: Tone;
  label: string;
  value: string;
  hint?: string;
};

/** Indicador del dashboard: icono, etiqueta y valor grande. */
export function StatTile({ icon, tone = "brand", label, value, hint }: StatTileProps) {
  const c = useC();
  return (
    <View
      style={[
        styles.statCard,
        cardElevationShadow(),
        { backgroundColor: c.card, borderColor: c.cardBorder },
      ]}
    >
      <View style={styles.statTop}>
        <IconTile icon={icon} tone={tone} size={34} />
        <Text style={[styles.statLabel, { color: c.textSecondary }]} numberOfLines={1}>
          {label}
        </Text>
      </View>
      <Text
        style={[styles.statValue, { color: c.text }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      {hint ? (
        <Text style={[styles.statHint, { color: c.textMuted }]} numberOfLines={1}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

/** Día del período con barra proporcional al mejor día. */
export function PeriodoRow({
  item,
  max,
  last,
}: {
  item: VentasPorPeriodoData;
  max: number;
  last?: boolean;
}) {
  const c = useC();
  const ratio = max > 0 ? Math.max(0.04, item.montoTotal / max) : 0;
  return (
    <View
      style={[
        styles.periodoRow,
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.borderSubtle },
      ]}
    >
      <View style={styles.periodoHead}>
        <Text style={[styles.periodoFecha, { color: c.text }]}>{formatDateLabel(item.fecha)}</Text>
        <Text style={[styles.listRowMuted, { color: c.textSecondary }]}>
          {formatNumber(item.totalVentas)} venta{item.totalVentas === 1 ? "" : "s"}
        </Text>
        <Text style={[styles.listRowValue, { color: c.text }]}>
          {formatCurrency(item.montoTotal)}
        </Text>
      </View>
      <View style={[styles.barTrack, { backgroundColor: c.borderSubtle }]}>
        <View style={[styles.barFill, { backgroundColor: c.tint, width: `${Math.round(ratio * 100)}%` }]} />
      </View>
    </View>
  );
}

export function ProductoRow({
  item,
  rank,
  last,
}: {
  item: ProductosMasVendidosData;
  rank: number;
  last?: boolean;
}) {
  const c = useC();
  const podio = rank <= 3;
  return (
    <View
      style={[
        styles.productoRow,
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.borderSubtle },
      ]}
    >
      <View style={[styles.rankBadge, { backgroundColor: podio ? c.tint : c.tintMuted }]}>
        <Text style={[styles.rankText, { color: podio ? c.onPrimary : c.tint }]}>{rank}</Text>
      </View>
      <View style={styles.productoInfo}>
        <Text style={[styles.productoNombre, { color: c.text }]} numberOfLines={2}>
          {item.productoNombre}
        </Text>
        <Text style={[styles.productoCodigo, { color: c.textMuted }]}>
          {item.productoCodigo} · {formatNumber(item.cantidadVendida)} unid.
        </Text>
      </View>
      <Text style={[styles.listRowValue, { color: c.text }]}>{formatCurrency(item.montoTotal)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  statCard: {
    flex: 1,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md + 2,
    gap: 10,
  },
  statTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  statLabel: { flex: 1, fontSize: 13, fontWeight: "600" },
  statValue: { fontSize: 22, fontWeight: "800", letterSpacing: -0.5 },
  statHint: { fontSize: 12, marginTop: -6 },
  periodoRow: { paddingVertical: 10, gap: 8 },
  periodoHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  periodoFecha: { flex: 1, fontSize: 14, fontWeight: "600" },
  barTrack: { height: 6, borderRadius: 3, overflow: "hidden" },
  barFill: { height: 6, borderRadius: 3 },
  listRowMuted: { fontSize: 12 },
  listRowValue: { fontSize: 15, fontWeight: "800" },
  productoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    gap: 12,
  },
  rankBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  rankText: { fontSize: 13, fontWeight: "800" },
  productoInfo: { flex: 1, gap: 2 },
  productoNombre: { fontSize: 14, fontWeight: "700" },
  productoCodigo: { fontSize: 12 },
});
