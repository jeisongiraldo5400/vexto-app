import { useAuthStore } from "@/admin/auth/store/auth-store";
import {
  HeroCard,
  HeroLine,
  InfoRow,
  SectionCard,
} from "@/components/ui/design";
import { ActionButton, Line, QueryState, Screen } from "@/components/ui/kit";
import { formatCurrency, formatDateLabel } from "@/core/format";
import { canAccess } from "@/core/permissions";
import { useActionRunner } from "@/core/query/use-action-runner";
import { useLocalSearchParams } from "expo-router";

import { ESTADO_DEVOLUCION_LABEL, anularDevolucion } from "./adapters";
import { DevolucionItems } from "./components/devolucion-items";
import { DEVOLUCIONES_INVALIDATE, useDevolucionQuery } from "./hooks";

export function DevolucionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useAuthStore((s) => s.user);
  const q = useDevolucionQuery(id);
  const { busy, run } = useActionRunner(DEVOLUCIONES_INVALIDATE);
  const d = q.data;
  if (!d)
    return (
      <Screen>
        <QueryState
          isLoading={q.isLoading}
          error={q.error}
          onRetry={() => void q.refetch()}
        />
      </Screen>
    );

  const anulada = d.estado === "anulada";
  const proveedor = d.tipo === "proveedor";

  return (
    <Screen>
      <HeroCard
        eyebrow={d.numeroDevolucion ?? "Devolución"}
        title={
          anulada
            ? "Devolución anulada"
            : proveedor
              ? "Devolución a proveedor"
              : "Devolución de cliente"
        }
        amount={formatCurrency(d.total)}
        badge={ESTADO_DEVOLUCION_LABEL[d.estado] ?? d.estado}
        tone={anulada ? "error" : "brand"}
      >
        <HeroLine icon="event">{formatDateLabel(d.createdAt ?? "")}</HeroLine>
        <HeroLine icon="store">{d.almacenNombre ?? "—"}</HeroLine>
      </HeroCard>

      <SectionCard title="Datos de la devolución" icon="info-outline">
        {proveedor ? (
          <InfoRow label="Proveedor" value={d.proveedorNombre ?? "—"} />
        ) : (
          <InfoRow label="Cliente" value={d.clienteNombre ?? "Sin cliente"} />
        )}
        <InfoRow label="Almacén" value={d.almacenNombre ?? "—"} />
        <InfoRow label="Fecha" value={formatDateLabel(d.createdAt ?? "")} />
        <InfoRow label="Total" value={formatCurrency(d.total)} bold />
        {d.motivo ? <Line tone="secondary">{`Motivo: ${d.motivo}`}</Line> : null}
      </SectionCard>

      <DevolucionItems items={d.items} />

      {d.estado === "registrada" &&
        canAccess(user, "ventas", "devoluciones:eliminar") && (
          <SectionCard title="Anulación" icon="block">
            <Line tone="secondary">
              Anular revierte el movimiento de inventario de esta devolución.
            </Line>
            <ActionButton
              label="Anular devolución"
              variant="danger"
              busy={busy}
              confirm={{
                title: "Anular devolución",
                message:
                  "Se revertirá el movimiento de inventario de esta devolución. ¿Continuar?",
              }}
              onPress={() => void run(() => anularDevolucion(d.id))}
            />
          </SectionCard>
        )}
    </Screen>
  );
}
