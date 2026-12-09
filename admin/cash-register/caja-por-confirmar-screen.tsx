import { EmptyState, InfoRow, SectionCard } from "@/components/ui/design";
import { ActionButton, Line, QueryState, Screen, Title } from "@/components/ui/kit";
import { formatCurrency } from "@/core/format";
import { type Href, useRouter } from "expo-router";

import { formatFechaHora } from "./adapters";
import { etiquetaDiferencia } from "./cierre";
import { ConfirmarCierre } from "./components/confirmar-cierre";
import { useCierresPorConfirmarQuery } from "./hooks";

/**
 * Cierres de empleados que esperan al administrador. Mientras tanto el empleado no puede
 * vender; al confirmar, el efectivo contado pasa a la caja general.
 */
export function CajaPorConfirmarScreen() {
  const router = useRouter();
  const q = useCierresPorConfirmarQuery();
  const sesiones = q.data?.sesiones ?? [];

  return (
    <Screen>
      <Title subtitle="Confirma o rechaza los cierres de caja de tus empleados.">
        Cierres por confirmar
      </Title>
      <QueryState isLoading={q.isLoading} error={q.error} onRetry={() => void q.refetch()} />
      {q.isSuccess && sesiones.length === 0 ? (
        <EmptyState
          icon="fact-check"
          title="No hay cierres por confirmar"
          subtitle="Cuando un empleado cierre su caja, aparecerá aquí."
        />
      ) : null}
      {sesiones.map((s) => (
        <SectionCard key={s.id} title={s.usuarioNombre ?? "Empleado"} icon="person-outline">
          <InfoRow label="Cerró" value={formatFechaHora(s.cerradaAt)} />
          <InfoRow label="Esperado" value={formatCurrency(s.efectivoEsperado ?? 0)} />
          <InfoRow label="Contado" value={formatCurrency(s.efectivoContado ?? 0)} bold />
          {s.diferencia ? (
            <InfoRow
              label="Diferencia"
              value={etiquetaDiferencia(s.diferencia)}
              tone={s.diferencia < 0 ? "error" : "warning"}
            />
          ) : null}
          {s.observacionesCierre ? (
            <Line tone="secondary">{`Nota: ${s.observacionesCierre}`}</Line>
          ) : null}
          <ActionButton
            label="Ver detalle"
            onPress={() => router.push(`/(app)/caja/${s.id}` as Href)}
          />
          <ConfirmarCierre sesion={s} />
        </SectionCard>
      ))}
    </Screen>
  );
}
