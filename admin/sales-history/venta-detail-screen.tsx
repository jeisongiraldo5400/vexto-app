import { useAuthStore } from "@/admin/auth/store/auth-store";
import { formatFechaHora } from "@/admin/cash-register/adapters";
import { ESTADO_CREDITO_LABEL } from "@/admin/credits/adapters";
import {
  Badge,
  Divider,
  HeroCard,
  HeroLine,
  IconTile,
  InfoRow,
  SectionCard,
  type Tone,
} from "@/components/ui/design";
import { Line, QueryState, Screen } from "@/components/ui/kit";
import { Spacing } from "@/constants/theme";
import { formatCurrency } from "@/core/format";
import { canAccess } from "@/core/permissions";
import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";

import {
  devolucionVentaLabel,
  estadoVentaLabel,
  metodosPagoTexto,
  puedeAnularVentas,
  type VentaDetalle,
} from "./adapters";
import { AnularVentaSection } from "./components/anular-venta-section";
import { FacturaActions } from "./components/factura-actions";
import { useVentaDetalleQuery } from "./hooks";

const ESTADO_PAGO_LABEL: Record<string, string> = {
  completado: "Completado",
  pendiente: "Pendiente",
  parcial: "Parcial",
  cancelado: "Cancelado",
};

export function VentaDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useAuthStore((s) => s.user);
  const permitido = canAccess(user, "ventas", "ventas:ver", "pos:ver");
  const q = useVentaDetalleQuery(permitido ? id : "");
  if (!permitido)
    return (
      <Screen>
        <Line tone="secondary">No tienes permiso para ver ventas.</Line>
      </Screen>
    );
  if (!q.data)
    return (
      <Screen>
        <QueryState
          isLoading={q.isLoading}
          error={q.error}
          onRetry={() => void q.refetch()}
        />
      </Screen>
    );
  return <VentaDetail venta={q.data} />;
}

function tonoVenta(v: Pick<VentaDetalle, "estado" | "esCredito" | "saldoPendiente">): Tone {
  if (v.estado === "cancelada") return "error";
  if (v.esCredito || (v.saldoPendiente ?? 0) > 0) return "warning";
  return "success";
}

const TONO_PAGO: Record<string, Tone> = {
  completado: "success",
  pendiente: "warning",
  parcial: "warning",
  cancelado: "error",
};

function VentaDetail({ venta: v }: { venta: VentaDetalle }) {
  const user = useAuthStore((s) => s.user);
  const anulada = v.estado === "cancelada";
  const unidades = v.items.reduce((s, i) => s + i.cantidad, 0);

  return (
    <Screen>
      <HeroCard
        eyebrow={`Factura ${v.numeroFactura}`}
        title={anulada ? "Venta anulada" : "Total de la venta"}
        amount={formatCurrency(v.total)}
        badge={[estadoVentaLabel(v), devolucionVentaLabel(v)].filter((b): b is string => !!b)}
        tone={anulada || devolucionVentaLabel(v) ? "error" : "brand"}
      >
        <HeroLine icon="event">{formatFechaHora(v.fecha)}</HeroLine>
        <HeroLine icon="payments">{metodosPagoTexto(v)}</HeroLine>
      </HeroCard>

      <SectionCard title="Datos de la venta" icon="info-outline">
        <InfoRow label="Cliente" value={v.clienteNombre || "Sin cliente"} />
        <InfoRow label="Vendedor" value={v.usuarioNombre || "—"} />
        {v.almacenNombre ? <InfoRow label="Almacén" value={v.almacenNombre} /> : null}
        {v.esCredito && v.estadoCredito ? (
          <InfoRow
            label="Crédito"
            value={ESTADO_CREDITO_LABEL[v.estadoCredito] ?? v.estadoCredito}
            tone="warning"
          />
        ) : null}
        {v.observaciones ? <Line tone="secondary">{`Observaciones: ${v.observaciones}`}</Line> : null}
      </SectionCard>

      <SectionCard
        title="Productos"
        icon="shopping-bag"
        right={<Badge label={`${unidades} ${unidades === 1 ? "unidad" : "unidades"}`} tone="brand" />}
      >
        {v.items.length === 0 ? <Line tone="secondary">Sin productos.</Line> : null}
        {v.items.map((i, idx) => (
          <View key={`${i.productoId}-${idx}`} style={{ gap: Spacing.md }}>
            {idx > 0 ? <Divider /> : null}
            <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Line bold>{i.productoNombre}</Line>
                <Line tone="secondary">{`${i.cantidad} × ${formatCurrency(i.precioUnitario)}`}</Line>
              </View>
              <Line bold>{formatCurrency(i.subtotal)}</Line>
            </View>
          </View>
        ))}
        <Divider />
        <InfoRow label="Subtotal" value={formatCurrency(v.subtotal)} />
        {v.impuesto > 0 ? <InfoRow label="IVA" value={formatCurrency(v.impuesto)} /> : null}
        <InfoRow label="Total" value={formatCurrency(v.total)} big />
      </SectionCard>

      <SectionCard title="Pagos" icon="account-balance-wallet">
        <InfoRow label="Pagado" value={formatCurrency(v.totalPagado)} tone="success" />
        {v.saldoPendiente > 0 && !anulada ? (
          <InfoRow label="Saldo pendiente" value={formatCurrency(v.saldoPendiente)} tone="warning" bold />
        ) : null}
        {v.pagos.length === 0 ? (
          <Line tone="secondary">{`Sin pagos registrados · ${metodosPagoTexto(v)}`}</Line>
        ) : null}
        {v.pagos.map((p) => (
          <View key={p.id} style={{ gap: Spacing.md }}>
            <Divider />
            <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
              <IconTile icon="payments" size={34} tone={p.estado === "cancelado" ? "neutral" : "brand"} />
              <View style={{ flex: 1, gap: 2 }}>
                <Line bold>{p.metodoPagoNombre || "—"}</Line>
                <Line tone="secondary">{formatFechaHora(p.fechaPago)}</Line>
              </View>
              <View style={{ alignItems: "flex-end", gap: 4 }}>
                <Line bold>{formatCurrency(p.monto)}</Line>
                <Badge label={ESTADO_PAGO_LABEL[p.estado] ?? p.estado} tone={TONO_PAGO[p.estado] ?? "neutral"} />
              </View>
            </View>
          </View>
        ))}
      </SectionCard>

      <SectionCard title="Factura" icon="receipt-long">
        <FacturaActions venta={v} />
      </SectionCard>

      {puedeAnularVentas(user) && <AnularVentaSection venta={v} />}
    </Screen>
  );
}
