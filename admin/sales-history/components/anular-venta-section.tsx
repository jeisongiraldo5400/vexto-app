import {
  ActionButton,
  Chips,
  Field,
  Heading,
  Line,
} from "@/components/ui/kit";
import { formatCurrency } from "@/core/format";
import { useActionRunner } from "@/core/query/use-action-runner";
import { Alert } from "react-native";

import { getAnulacionVenta, type VentaDetalle } from "../adapters";
import { ANULAR_VENTA_INVALIDATE, useAnularVentaForm } from "../hooks";

/** Anulación de la venta (solo administradores; la visibilidad la decide la pantalla). */
export function AnularVentaSection({ venta }: { venta: VentaDetalle }) {
  const regla = getAnulacionVenta(venta);
  if (!regla.visible) return null;
  return (
    <>
      <Heading>Anular venta</Heading>
      {regla.permitida ? (
        <AnularVentaForm venta={venta} />
      ) : (
        <Line tone="warning">{regla.motivoBloqueo ?? ""}</Line>
      )}
    </>
  );
}

function AnularVentaForm({ venta }: { venta: VentaDetalle }) {
  const form = useAnularVentaForm(venta);
  const { busy, run } = useActionRunner(ANULAR_VENTA_INVALIDATE);
  const mensaje =
    `¿Anular la venta ${venta.numeroFactura}? Los productos vuelven al inventario` +
    (form.total > 0
      ? ` y se devolverán ${formatCurrency(form.total)} al cliente desde tu caja.`
      : ".") +
    " Esta acción no se puede deshacer.";

  return (
    <>
      <Field
        label="Motivo de la anulación"
        value={form.motivo}
        onChange={(v) => {
          form.setMotivo(v.slice(0, 500));
          form.setMotivoTocado(true);
        }}
        multiline
      />
      {form.errorMotivo ? (
        <Line tone="error">{form.errorMotivo}</Line>
      ) : (
        <Line tone="secondary">Obligatorio, mínimo 5 caracteres.</Line>
      )}

      {form.hayReembolso && !form.obligatorio && (
        <Chips
          options={[
            { value: "no", label: "Sin reembolso" },
            { value: "si", label: "Reembolsar al cliente" },
          ]}
          value={form.reembolsar ? "si" : "no"}
          onChange={(v) => form.setReembolsar(v === "si")}
        />
      )}

      {form.activo && (
        <>
          <Line tone="secondary">
            {form.obligatorio
              ? `Al anular una venta pagada se devuelve todo lo cobrado (${formatCurrency(form.maximo)}). Sale de tu caja abierta.`
              : `Dinero que devuelves al cliente (máximo ${formatCurrency(form.maximo)}). Sale de tu caja abierta.`}
          </Line>
          {form.lineas.map((l) => (
            <Field
              key={l.metodoPagoId}
              label={`Reembolso ${l.metodoPagoNombre}`}
              kind="money"
              value={l.texto}
              onChange={(t) => form.setMonto(l.metodoPagoId, t)}
            />
          ))}
          <Line bold>{`Total a reembolsar: ${formatCurrency(form.total)}`}</Line>
          {form.errorReembolso ? (
            <Line tone="error">{form.errorReembolso}</Line>
          ) : null}
        </>
      )}

      <ActionButton
        label="Anular venta"
        variant="danger"
        busy={busy}
        disabled={form.invalid}
        confirm={{
          title: "Anular venta",
          message: mensaje,
          confirmText: "Anular",
        }}
        onPress={() =>
          void run(form.anular).then((ok) => {
            if (ok)
              Alert.alert(
                "Venta anulada",
                `La venta ${venta.numeroFactura} quedó anulada.`,
              );
          })
        }
      />
    </>
  );
}
