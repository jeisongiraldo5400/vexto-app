import { ListCard, type Tone } from "@/components/ui/design";
import { formatCurrency, formatDateLabel } from "@/core/format";

import { ESTADO_PAGO_LABEL, type Pago } from "../adapters";

const TONO_PAGO: Record<string, Tone> = {
  completado: "success",
  pendiente: "warning",
  parcial: "warning",
  cancelado: "error",
};

/** Fila del listado: factura, cliente, fecha, método, monto y estado. */
export function PagoRow({ pago: p }: { pago: Pago }) {
  const tone = TONO_PAGO[p.estado] ?? "neutral";
  return (
    <ListCard
      icon={
        p.estado === "cancelado"
          ? "block"
          : p.creditoId
            ? "credit-score"
            : "payments"
      }
      tone={p.estado === "cancelado" ? "error" : "brand"}
      title={p.numeroFactura}
      subtitle={p.clienteNombre ?? "Sin cliente"}
      meta={[
        formatDateLabel(p.fechaPago ?? p.createdAt ?? ""),
        p.metodoPagoNombre,
        p.creditoId ? "Abono a crédito" : null,
      ]
        .filter(Boolean)
        .join(" · ")}
      amount={formatCurrency(p.monto)}
      badge={ESTADO_PAGO_LABEL[p.estado] ?? p.estado}
      badgeTone={tone}
    />
  );
}
