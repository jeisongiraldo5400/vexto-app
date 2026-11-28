import { ChoiceField } from "@/admin/repairs/choice-field";
import type { PaymentForm } from "@/admin/repairs/hooks";
import { Badge, Divider, InfoRow, SectionCard } from "@/components/ui/design";
import { formatCurrency, formatDateLabel } from "@/core/format";
import { View } from "react-native";
import {
  RButton,
  RField,
  RItem,
  RSubheading,
  RText,
  useRepairDetailCtx,
  type SectionProps,
} from "./repair-ui";
import { miscLabel, miscTone } from "./repair-status";

/** Saldo, pagos registrados (con reversión) y nuevo abono. */
export function PaymentsSection({
  order: o,
  closed,
  resources,
  form,
}: SectionProps & { form: PaymentForm }) {
  const { can } = useRepairDetailCtx();
  if (!can("pagos:ver", "pagos")) return null;
  const pendiente = o.saldo?.pendiente;
  return (
    <SectionCard title="Cobros" icon="payments">
      <InfoRow
        label="Total"
        value={o.saldo?.total != null ? formatCurrency(o.saldo.total) : "Sin aprobar"}
      />
      <InfoRow
        label="Pagado"
        value={formatCurrency(o.saldo?.pagado ?? 0)}
        tone="success"
      />
      <Divider />
      <InfoRow
        label="Saldo"
        value={pendiente != null ? formatCurrency(pendiente) : "—"}
        tone={pendiente != null && pendiente > 0 ? "warning" : undefined}
        big
      />
      {(o.pagos ?? []).length > 0 ? <RSubheading>Pagos registrados</RSubheading> : null}
      {(o.pagos ?? []).map((p) => (
        <RItem key={p.id}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <View>
              <RText bold>{formatCurrency(Number(p.monto))}</RText>
              {p.fecha_pago ? (
                <RText tone="secondary">{formatDateLabel(p.fecha_pago)}</RText>
              ) : null}
            </View>
            <Badge label={miscLabel(p.estado)} tone={miscTone(p.estado)} />
          </View>
          {can("pagos:editar", "pagos") && p.estado === "completado" && (
            <RButton
              label="Revertir pago"
              variant="danger"
              action={() => form.revert(p.id)}
              confirm={{
                title: "Revertir pago",
                message: `¿Revertir el pago de ${formatCurrency(Number(p.monto))}?`,
              }}
            />
          )}
        </RItem>
      ))}
      {can("pagos:crear", "pagos") && !closed && (
        <>
          <Divider />
          <RSubheading>Nuevo abono</RSubheading>
          <ChoiceField
            label="Método"
            value={form.method}
            onChange={form.setMethod}
            options={resources?.metodos ?? []}
          />
          <RField
            label="Monto"
            value={form.amount}
            onChange={form.setAmount}
            kind="money"
          />
          {form.cobro.esEfectivo ? (
            <>
              <RField
                label="Monto recibido (opcional)"
                value={form.received}
                onChange={form.setReceived}
                kind="money"
              />
              {form.cobro.error ? <RText tone="error">{form.cobro.error}</RText> : null}
              {form.cobro.cambio != null ? (
                <InfoRow
                  label="Cambio"
                  value={formatCurrency(form.cobro.cambio)}
                  tone="success"
                  bold
                />
              ) : null}
            </>
          ) : null}
          <RButton
            label="Registrar pago"
            variant="primary"
            action={form.pay}
            disabled={form.invalid}
          />
        </>
      )}
    </SectionCard>
  );
}
