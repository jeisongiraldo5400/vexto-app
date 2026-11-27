import { formatFechaHora } from "@/admin/cash-register/adapters";
import { Card, Line } from "@/components/ui/kit";

import { TIPO_LABEL, cantidadConSigno, type Movimiento } from "../adapters";

const TONO = {
  entrada: "success",
  devolucion: "success",
  salida: "error",
  venta: "error",
  ajuste: "warning",
  transferencia: "text",
} as const;

export function MovimientoCard({
  m,
  usuarioActualId,
}: {
  m: Movimiento;
  usuarioActualId: string | null;
}) {
  const usuario =
    m.usuarioNombre ?? (m.usuarioId && m.usuarioId === usuarioActualId ? "Tú" : null);
  const destino =
    m.tipo === "transferencia" && m.almacenDestinoNombre
      ? ` → ${m.almacenDestinoNombre}`
      : "";
  return (
    <Card>
      <Line bold tone={TONO[m.tipo] ?? "text"}>
        {`${TIPO_LABEL[m.tipo] ?? m.tipo} · ${cantidadConSigno(m)}`}
      </Line>
      <Line bold>{m.productoNombre}</Line>
      <Line tone="secondary">
        {`${m.almacenNombre ?? "Almacén"}${destino} · ${m.cantidadAnterior} → ${m.cantidadNueva}`}
      </Line>
      {destino && m.cantidadAnteriorDestino != null && m.cantidadNuevaDestino != null ? (
        <Line tone="secondary">
          {`Destino: ${m.cantidadAnteriorDestino} → ${m.cantidadNuevaDestino}`}
        </Line>
      ) : null}
      {m.observaciones ? <Line>{m.observaciones}</Line> : null}
      {m.referenciaNumero ? (
        <Line tone="secondary">{`Referencia ${m.referenciaNumero}`}</Line>
      ) : null}
      <Line tone="secondary">
        {`${formatFechaHora(m.createdAt)}${usuario ? ` · ${usuario}` : ""}`}
      </Line>
    </Card>
  );
}
