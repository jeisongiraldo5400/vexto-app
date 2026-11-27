import { useAuthStore } from "@/admin/auth/store/auth-store";
import { formatFechaHora } from "@/admin/cash-register/adapters";
import { ESTADO_CREDITO_LABEL } from "@/admin/credits/adapters";
import {
  Card,
  Heading,
  Line,
  QueryState,
  Screen,
} from "@/components/ui/kit";
import { formatCurrency } from "@/core/format";
import { canAccess } from "@/core/permissions";
import { useLocalSearchParams } from "expo-router";

import {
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

function VentaDetail({ venta: v }: { venta: VentaDetalle }) {
  const user = useAuthStore((s) => s.user);
  const anulada = v.estado === "cancelada";

  return (
    <Screen>
      <Card>
        <Line bold tone={anulada ? "error" : "text"}>
          {`${v.numeroFactura} · ${estadoVentaLabel(v)}`}
        </Line>
        <Line>{`Fecha: ${formatFechaHora(v.fecha)}`}</Line>
        <Line>{`Cliente: ${v.clienteNombre || "Sin cliente"}`}</Line>
        <Line>{`Vendedor: ${v.usuarioNombre || "—"}`}</Line>
        {v.almacenNombre ? <Line>{`Almacén: ${v.almacenNombre}`}</Line> : null}
        {v.esCredito && v.estadoCredito ? (
          <Line tone="secondary">
            {`Crédito: ${ESTADO_CREDITO_LABEL[v.estadoCredito] ?? v.estadoCredito}`}
          </Line>
        ) : null}
        {v.observaciones ? (
          <Line tone="secondary">{`Observaciones: ${v.observaciones}`}</Line>
        ) : null}
      </Card>

      <Heading>Productos</Heading>
      {v.items.length === 0 ? <Line tone="secondary">Sin productos.</Line> : null}
      {v.items.map((i, idx) => (
        <Line key={`${i.productoId}-${idx}`}>
          {`${i.productoNombre} × ${i.cantidad} · ${formatCurrency(i.precioUnitario)} c/u · ${formatCurrency(i.subtotal)}`}
        </Line>
      ))}

      <Heading>Totales</Heading>
      <Card>
        <Line>{`Subtotal: ${formatCurrency(v.subtotal)}`}</Line>
        {v.impuesto > 0 ? <Line>{`IVA: ${formatCurrency(v.impuesto)}`}</Line> : null}
        <Line bold>{`Total: ${formatCurrency(v.total)}`}</Line>
        <Line>{`Pagado: ${formatCurrency(v.totalPagado)}`}</Line>
        {v.saldoPendiente > 0 && !anulada ? (
          <Line bold tone="warning">
            {`Saldo pendiente: ${formatCurrency(v.saldoPendiente)}`}
          </Line>
        ) : null}
      </Card>

      <Heading>Pagos</Heading>
      {v.pagos.length === 0 ? (
        <Line tone="secondary">{`Sin pagos registrados · ${metodosPagoTexto(v)}`}</Line>
      ) : null}
      {v.pagos.map((p) => (
        <Line key={p.id} tone={p.estado === "cancelado" ? "secondary" : "text"}>
          {`${formatFechaHora(p.fechaPago)} · ${p.metodoPagoNombre || "—"} · ${formatCurrency(p.monto)} · ${ESTADO_PAGO_LABEL[p.estado] ?? p.estado}`}
        </Line>
      ))}

      <Heading>Factura</Heading>
      <FacturaActions venta={v} />

      {puedeAnularVentas(user) && <AnularVentaSection venta={v} />}
    </Screen>
  );
}
