import { useAuthStore } from "@/admin/auth/store/auth-store";
import {
  MetodoCobroFields,
  ReembolsoFields,
} from "@/admin/cash-register/components/cobro-fields";
import { useMetodosCaja } from "@/admin/cash-register/hooks";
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

import {
  ESTADO_SEPARADO_LABEL,
  MIN_OBSERVACIONES_CANCELACION,
  retirarSeparado,
  type Separado,
} from "./adapters";
import { SeparadoItems } from "./components/separado-items";
import {
  SEPARADOS_INVALIDATE,
  useAbonoSeparadoForm,
  useCancelarSeparadoForm,
  useSeparadoQuery,
} from "./hooks";

export function SeparadoDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useSeparadoQuery(id);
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
  return <SeparadoDetail separado={q.data} />;
}

function SeparadoDetail({ separado: s }: { separado: Separado }) {
  const user = useAuthStore((st) => st.user);
  const can = (p: string) => canAccess(user, "ventas", p);
  const { busy, run } = useActionRunner(SEPARADOS_INVALIDATE);
  const metodos = useMetodosCaja();
  const activo = s.estado === "pendiente";
  const cancelado = s.estado === "cancelado";
  const abonado = Math.max(0, s.total - s.saldoPendiente);
  const abono = useAbonoSeparadoForm(s.id, s.saldoPendiente, metodos.options);
  const cancelar = useCancelarSeparadoForm(s.id, abonado);

  return (
    <Screen>
      <HeroCard
        eyebrow={s.numeroSeparado ?? "Separado"}
        title={
          cancelado
            ? "Separado cancelado"
            : s.saldoPendiente > 0
              ? "Saldo pendiente"
              : "Pagado por completo"
        }
        amount={formatCurrency(
          !cancelado && s.saldoPendiente > 0 ? s.saldoPendiente : s.total,
        )}
        badge={ESTADO_SEPARADO_LABEL[s.estado] ?? s.estado}
        tone={cancelado ? "error" : "brand"}
      >
        <HeroLine icon="account-balance-wallet">
          {`Total ${formatCurrency(s.total)} · Abonado ${formatCurrency(abonado)}`}
        </HeroLine>
        <HeroLine icon="event">
          {`Retiro hasta ${formatDateLabel(s.fechaLimiteRetiro ?? "")}`}
        </HeroLine>
      </HeroCard>

      <SectionCard title="Datos del separado" icon="info-outline">
        <InfoRow label="Cliente" value={s.clienteNombre ?? "—"} />
        <InfoRow label="Almacén" value={s.almacenNombre ?? "—"} />
        <InfoRow
          label="Retiro hasta"
          value={formatDateLabel(s.fechaLimiteRetiro ?? "")}
        />
      </SectionCard>

      <SectionCard title="Pagos" icon="account-balance-wallet">
        <InfoRow label="Total" value={formatCurrency(s.total)} bold />
        <InfoRow label="Anticipo" value={formatCurrency(s.anticipo)} />
        <InfoRow
          label="Abonado"
          value={formatCurrency(abonado)}
          tone="success"
        />
        <InfoRow
          label="Saldo"
          value={formatCurrency(s.saldoPendiente)}
          tone={s.saldoPendiente > 0 ? "warning" : "success"}
          big
        />
      </SectionCard>

      {cancelado && s.observacionesCancelacion ? (
        <SectionCard title="Motivo de cancelación" icon="block">
          <Line tone="error">{s.observacionesCancelacion}</Line>
        </SectionCard>
      ) : null}

      <SeparadoItems items={s.items} />

      {activo && can("separados:editar") && s.saldoPendiente > 0 && (
        <SectionCard title="Registrar abono" icon="add-card">
          <Field
            label="Monto del abono"
            kind="money"
            value={abono.amount}
            onChange={abono.setAmount}
          />
          {abono.error ? <Line tone="error">{abono.error}</Line> : null}
          {abono.conCaja ? (
            <MetodoCobroFields
              metodos={metodos.options}
              metodoId={abono.method}
              onMetodo={abono.setMethod}
              recibido={abono.received}
              onRecibido={abono.setReceived}
              cobro={abono.cobro}
            />
          ) : null}
          <ActionButton
            label="Registrar abono"
            variant="primary"
            busy={busy}
            disabled={abono.invalid}
            confirm={{
              title: "Registrar abono",
              message: `¿Abonar ${formatCurrency(abono.monto)} al separado?`,
            }}
            onPress={() => void run(abono.pay)}
          />
        </SectionCard>
      )}

      {activo && can("separados:editar") && s.saldoPendiente <= 0 && (
        <SectionCard title="Entrega" icon="local-shipping">
          <Line tone="secondary">
            El separado está pagado. Entrega los productos al cliente.
          </Line>
          <ActionButton
            label="Entregar al cliente"
            variant="primary"
            busy={busy}
            confirm={{
              title: "Entregar separado",
              message: "¿Confirmas que el cliente retira los productos?",
            }}
            onPress={() => void run(() => retirarSeparado(s.id))}
          />
        </SectionCard>
      )}

      {activo && can("separados:eliminar") && (
        <SectionCard title="Cancelar separado" icon="cancel">
          <Field
            label="Motivo de la cancelación"
            value={cancelar.observaciones}
            onChange={cancelar.setObservaciones}
            multiline
          />
          {cancelar.observaciones !== "" && cancelar.invalid ? (
            <Line tone="error">
              {`El motivo debe tener al menos ${MIN_OBSERVACIONES_CANCELACION} caracteres.`}
            </Line>
          ) : null}
          {cancelar.conCaja && abonado > 0 ? (
            <ReembolsoFields
              metodos={metodos.options}
              metodoId={cancelar.refundMethod}
              onMetodo={cancelar.setRefundMethod}
              monto={cancelar.refundAmount}
              onMonto={cancelar.setRefundAmount}
              evaluado={cancelar.reembolso}
              maximo={abonado}
            />
          ) : null}
          <ActionButton
            label="Cancelar separado"
            variant="danger"
            busy={busy}
            disabled={cancelar.invalid}
            confirm={{
              title: "Cancelar separado",
              message: cancelar.reembolso.reembolso
                ? `Se liberará el stock reservado y se reembolsarán ${formatCurrency(cancelar.reembolso.reembolso.monto)} desde tu caja. ¿Continuar?`
                : "Se liberará el stock reservado y se anularán el anticipo y los abonos. ¿Continuar?",
            }}
            onPress={() => void run(cancelar.cancel)}
          />
        </SectionCard>
      )}
    </Screen>
  );
}
