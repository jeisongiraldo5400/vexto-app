import { ListCard } from "@/components/ui/design";
import { formatCurrency, formatDateLabel, formatNumber } from "@/core/format";

import { ESTADO_ENTRADA_LABEL, type Entrada } from "../adapters";

/** Fila del listado de entradas: número, proveedor, factura, fecha, cantidades, total y estado. */
export function EntradaCard({ entrada: e, onPress }: { entrada: Entrada; onPress: () => void }) {
  const anulada = e.estado === "ANULADA";
  return (
    <ListCard
      icon="move-to-inbox"
      tone={anulada ? "neutral" : "brand"}
      title={e.numero}
      subtitle={[e.proveedorNombre ?? "Sin proveedor", e.numeroFactura ? `Factura ${e.numeroFactura}` : null]
        .filter(Boolean)
        .join(" · ")}
      meta={`${e.fechaDocumento ? formatDateLabel(e.fechaDocumento) : "—"} · ${formatNumber(e.cantidadProductos)} producto(s) · ${formatNumber(e.unidades)} u.`}
      amount={e.total !== null ? formatCurrency(e.total) : undefined}
      badge={ESTADO_ENTRADA_LABEL[e.estado]}
      badgeTone={anulada ? "error" : "success"}
      label={`Entrada ${e.numero}`}
      onPress={onPress}
    />
  );
}
