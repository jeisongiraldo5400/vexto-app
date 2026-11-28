import { useAuthStore } from "@/admin/auth/store/auth-store";
import { ChoiceField } from "@/admin/repairs/choice-field";
import {
  HeroCard,
  HeroLine,
  InfoRow,
  SectionCard,
} from "@/components/ui/design";
import {
  ActionButton,
  Field,
  Line,
  QueryState,
  Screen,
} from "@/components/ui/kit";
import { formatCurrency, formatDateLabel } from "@/core/format";
import { canAccess } from "@/core/permissions";
import { useActionRunner } from "@/core/query/use-action-runner";
import { useLocalSearchParams } from "expo-router";
import { Alert } from "react-native";

import {
  ESTADO_CREDITO_LABEL,
  puedeAbonar,
  saldoTotal,
  type CreditoDetalle,
} from "./adapters";
import { CreditoAbonos } from "./components/credito-abonos";
import { CreditoCuotas } from "./components/credito-cuotas";
import { CreditoItems } from "./components/credito-items";
import {
  CREDITOS_INVALIDATE,
  useAbonoCreditoForm,
  useAbonosCreditoQuery,
  useCreditoQuery,
  useMetodosAbono,
} from "./hooks";

export function CreditoDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useCreditoQuery(id);
  if (!q.data)
    return (
      <Screen>
        <QueryState
          isLoading={q.isLoading}
          error={q.error}
          onRetry={() => void q.refetch()}
        />
      </Screen>
    );
  return <CreditoDetail credito={q.data} />;
}

function CreditoDetail({ credito: c }: { credito: CreditoDetalle }) {
  const user = useAuthStore((s) => s.user);
  const verPagos = canAccess(
    user,
    "pagos",
    "pagos:ver",
    "pos:ver",
    "ventas:ver",
  );
  // POST /pagos: licencia de pagos y cualquiera de estos permisos (como el backend).
  const abonar =
    canAccess(
      user,
      "pagos",
      "pagos:crear",
      "pos:crear",
      "ventas:crear",
      "ventas:editar",
    ) && puedeAbonar(c);
  const abonos = useAbonosCreditoQuery(c, verPagos);
  const saldo = saldoTotal(c);
  const pagado = Math.max(0, c.montoTotal - saldo);
  const cancelado = c.estado === "cancelado";

  return (
    <Screen>
      <HeroCard
        eyebrow={`Factura ${c.numeroFactura}`}
        title={
          cancelado
            ? "Venta a crédito cancelada"
            : saldo > 0
              ? "Saldo pendiente"
              : "Pagado por completo"
        }
        amount={formatCurrency(!cancelado && saldo > 0 ? saldo : c.montoTotal)}
        badge={ESTADO_CREDITO_LABEL[c.estado] ?? c.estado}
        tone={cancelado ? "error" : "brand"}
      >
        <HeroLine icon="person">{c.clienteNombre || "—"}</HeroLine>
        {c.fechaVencimiento ? (
          <HeroLine icon="event">{`Vence ${formatDateLabel(c.fechaVencimiento)}`}</HeroLine>
        ) : null}
      </HeroCard>

      <SectionCard title="Resumen" icon="info-outline">
        <InfoRow label="Total" value={formatCurrency(c.montoTotal)} bold />
        {c.cuotaInicial ? (
          <InfoRow
            label="Cuota inicial"
            value={formatCurrency(c.cuotaInicial)}
          />
        ) : null}
        <InfoRow label="Pagado" value={formatCurrency(pagado)} tone="success" />
        <InfoRow
          label="Saldo pendiente"
          value={formatCurrency(saldo)}
          tone={saldo > 0 ? "warning" : "success"}
          big
        />
        {c.numeroCuotas ? (
          <InfoRow
            label="Plan"
            value={[`${c.numeroCuotas} cuotas`, c.frecuencia]
              .filter(Boolean)
              .join(" · ")}
          />
        ) : null}
      </SectionCard>

      <CreditoCuotas cuotas={c.cuotas ?? []} />
      <CreditoItems items={c.items ?? []} />

      {verPagos && (
        <CreditoAbonos
          abonos={abonos.data ?? []}
          isLoading={abonos.isLoading}
          error={abonos.error}
          onRetry={() => void abonos.refetch()}
        />
      )}

      {abonar && <AbonoCreditoSection credito={c} />}
    </Screen>
  );
}

function AbonoCreditoSection({ credito }: { credito: CreditoDetalle }) {
  const form = useAbonoCreditoForm(credito);
  const metodos = useMetodosAbono();
  const { busy, run } = useActionRunner(CREDITOS_INVALIDATE);
  return (
    <SectionCard title="Registrar abono" icon="add-card">
      <ChoiceField
        label="Método de pago"
        value={form.method}
        onChange={form.setMethod}
        options={metodos.options}
      />
      <Field
        label="Monto del abono"
        kind="money"
        value={form.amount}
        onChange={form.setAmount}
      />
      <Field
        label="Observaciones"
        value={form.notes}
        onChange={form.setNotes}
      />
      {form.error ? <Line tone="error">{form.error}</Line> : null}
      <ActionButton
        label="Registrar abono"
        variant="primary"
        busy={busy}
        disabled={form.invalid}
        confirm={{
          title: "Registrar abono",
          message: `¿Abonar ${formatCurrency(form.monto)} al crédito ${credito.numeroFactura}?`,
        }}
        onPress={() =>
          void run(async () => {
            const res = await form.pay();
            if (res?.creditoLiquidado)
              Alert.alert("Crédito liquidado", "El crédito quedó pagado.");
          })
        }
      />
    </SectionCard>
  );
}
