import { ListCard } from "@/components/ui/design";
import { formatCurrency, formatDateLabel } from "@/core/format";

import { ESTADO_CREDITO_LABEL, saldoTotal, type Credito } from "../adapters";
import { tonoEstadoCredito } from "./estado-credito";

/** Fila del listado: factura, cliente, saldo, vencimiento, total y estado. */
export function CreditoRow({
  credito: c,
  onPress,
}: {
  credito: Credito;
  onPress: () => void;
}) {
  const t = tonoEstadoCredito(c.estado);
  return (
    <ListCard
      label={`Crédito ${c.numeroFactura}`}
      onPress={onPress}
      icon={
        c.estado === "pagado"
          ? "task-alt"
          : c.estado === "cancelado"
            ? "block"
            : "credit-score"
      }
      tone={t === "error" ? "error" : t === "success" ? "success" : "brand"}
      title={c.numeroFactura}
      subtitle={c.clienteNombre || "Cliente"}
      meta={[
        `Saldo ${formatCurrency(saldoTotal(c))}`,
        c.fechaVencimiento
          ? `Vence ${formatDateLabel(c.fechaVencimiento)}`
          : null,
      ]
        .filter(Boolean)
        .join(" · ")}
      amount={formatCurrency(c.montoTotal)}
      badge={ESTADO_CREDITO_LABEL[c.estado] ?? c.estado}
      badgeTone={t}
    />
  );
}
