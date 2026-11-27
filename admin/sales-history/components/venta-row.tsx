import { formatFechaHora } from "@/admin/cash-register/adapters";
import { Card, Line } from "@/components/ui/kit";
import { formatCurrency } from "@/core/format";

import { estadoVentaLabel, metodosPagoTexto, type Venta } from "../adapters";

/** Fila del historial: factura, estado, fecha, cliente, total y métodos de pago. */
export function VentaRow({
  venta: v,
  onPress,
}: {
  venta: Venta;
  onPress: () => void;
}) {
  const anulada = v.estado === "cancelada";
  return (
    <Card label={`Venta ${v.numeroFactura}`} onPress={onPress}>
      <Line bold tone={anulada ? "error" : "text"}>
        {`${v.numeroFactura} · ${estadoVentaLabel(v)}`}
      </Line>
      <Line tone="secondary">
        {`${formatFechaHora(v.fecha)} · ${v.clienteNombre || "Sin cliente"}`}
      </Line>
      <Line>{`Total ${formatCurrency(v.total)} · ${metodosPagoTexto(v)}`}</Line>
    </Card>
  );
}
