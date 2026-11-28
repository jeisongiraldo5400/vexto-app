import { useAuthStore } from "@/admin/auth/store/auth-store";
import { formatMoney, formatPct, rangoPeriodo, type PeriodoBalance } from "@/admin/balance/adapters";
import { useBalanceGeneralQuery } from "@/admin/balance/hooks";
import { InfoRow, SectionCard } from "@/components/ui/design";
import { ActionButton } from "@/components/ui/kit";
import { canOpenPath } from "@/core/permissions";
import { type Href, useRouter } from "expo-router";
import { useMemo } from "react";

/**
 * Resumen del balance general (utilidad, ventas, flujo y cartera) con acceso a la pantalla
 * completa. Se muestra en Caja con el balance de hoy. Solo para quien puede ver reportes.
 */
export function BalanceResumenCard({
  periodo = "hoy",
  titulo = "Balance de hoy",
}: {
  periodo?: PeriodoBalance;
  titulo?: string;
}) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const permitido = canOpenPath(user, "/balance");
  const rango = useMemo(() => rangoPeriodo(periodo), [periodo]);
  const q = useBalanceGeneralQuery(rango, permitido);
  const b = q.data;
  if (!permitido || !b?.resultados) return null;

  const r = b.resultados;
  const cartera = b.cartera.saldoCreditos + b.cartera.saldoSeparados;
  return (
    <SectionCard title={titulo} icon="insights">
      <InfoRow
        label="Utilidad neta"
        value={`${formatMoney(r.utilidadNeta)} · ${formatPct(r.margenNeto)}`}
        tone={r.utilidadNeta < 0 ? "error" : "success"}
        bold
      />
      <InfoRow label="Ventas netas" value={formatMoney(r.ventasNetas)} />
      <InfoRow
        label="Flujo neto (entradas − salidas)"
        value={formatMoney(b.flujo.neto)}
        tone={b.flujo.neto < 0 ? "error" : undefined}
      />
      <InfoRow label="Cartera por cobrar" value={formatMoney(cartera)} />
      <ActionButton
        label="Ver balance completo"
        icon="arrow-forward"
        compact
        onPress={() => router.push("/(app)/balance" as Href)}
      />
    </SectionCard>
  );
}
