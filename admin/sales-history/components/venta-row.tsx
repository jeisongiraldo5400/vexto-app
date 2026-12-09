import { formatFechaHora } from "@/admin/cash-register/adapters";
import { ListCard, type Tone } from "@/components/ui/design";
import { formatCurrency } from "@/core/format";

import {
  devolucionVentaLabel,
  estadoVentaLabel,
  metodosPagoTexto,
  type Venta,
} from "../adapters";

function tono(v: Venta): Tone {
  if (v.estado === "cancelada") return "error";
  if (v.esCredito || (v.saldoPendiente ?? 0) > 0) return "warning";
  return "success";
}

/** Fila del historial: factura, cliente, fecha, métodos de pago, total y estado. */
export function VentaRow({
  venta: v,
  onPress,
}: {
  venta: Venta;
  onPress: () => void;
}) {
  const t = tono(v);
  // Con devolución, el estado de pago pasa a gris y se agrega uno rojo.
  const devolucion = devolucionVentaLabel(v);
  return (
    <ListCard
      label={`Venta ${v.numeroFactura}`}
      onPress={onPress}
      icon={t === "error" ? "block" : "receipt-long"}
      tone={t === "error" ? "error" : "brand"}
      title={v.numeroFactura}
      subtitle={v.clienteNombre || "Sin cliente"}
      meta={`${formatFechaHora(v.fecha)} · ${metodosPagoTexto(v)}`}
      amount={formatCurrency(v.total)}
      badge={estadoVentaLabel(v)}
      badgeTone={devolucion ? "neutral" : t}
      extraBadge={devolucion ? { label: devolucion, tone: "error" } : undefined}
    />
  );
}
