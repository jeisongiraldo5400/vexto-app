import { ListCard } from "@/components/ui/design";
import { formatCurrency, formatDateLabel } from "@/core/format";

import { ESTADO_DEVOLUCION_LABEL, type Devolucion } from "../adapters";

/** Fila del listado: número, cliente o proveedor, fecha, total y estado. */
export function DevolucionRow({
  devolucion: d,
  onPress,
}: {
  devolucion: Devolucion;
  onPress: () => void;
}) {
  const anulada = d.estado === "anulada";
  const proveedor = d.tipo === "proveedor";
  return (
    <ListCard
      label={`Devolución ${d.numeroDevolucion ?? ""}`.trim()}
      onPress={onPress}
      icon={anulada ? "block" : proveedor ? "local-shipping" : "assignment-return"}
      tone={anulada ? "error" : proveedor ? "info" : "brand"}
      title={d.numeroDevolucion ?? "Devolución"}
      subtitle={
        proveedor
          ? `Proveedor: ${d.proveedorNombre ?? "—"}`
          : `Cliente: ${d.clienteNombre ?? "Sin cliente"}`
      }
      meta={[formatDateLabel(d.createdAt ?? ""), d.almacenNombre].filter(Boolean).join(" · ")}
      amount={formatCurrency(d.total)}
      badge={ESTADO_DEVOLUCION_LABEL[d.estado] ?? d.estado}
      badgeTone={anulada ? "error" : "success"}
    />
  );
}
