import { ListCard } from "@/components/ui/design";
import { formatCurrency, formatDateLabel } from "@/core/format";

import { ESTADO_SEPARADO_LABEL, type Separado } from "../adapters";
import { iconoSeparado, tonoSeparado } from "./estado-separado";

/** Fila del listado: número, cliente, saldo, fecha de retiro, total y estado. */
export function SeparadoRow({
  separado: s,
  onPress,
}: {
  separado: Separado;
  onPress: () => void;
}) {
  const t = tonoSeparado(s);
  return (
    <ListCard
      label={`Separado ${s.numeroSeparado ?? ""}`.trim()}
      onPress={onPress}
      icon={iconoSeparado(s)}
      tone={t === "error" ? "error" : t === "success" ? "success" : "brand"}
      title={s.numeroSeparado ?? "Separado"}
      subtitle={s.clienteNombre ?? "Cliente"}
      meta={`Saldo ${formatCurrency(s.saldoPendiente)} · Retiro hasta ${formatDateLabel(s.fechaLimiteRetiro ?? "")}`}
      amount={formatCurrency(s.total)}
      badge={ESTADO_SEPARADO_LABEL[s.estado] ?? s.estado}
      badgeTone={t}
    />
  );
}
