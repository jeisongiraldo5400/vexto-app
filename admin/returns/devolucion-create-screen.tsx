import { ReembolsoFields } from "@/admin/cash-register/components/cobro-fields";
import { useMetodosCaja } from "@/admin/cash-register/hooks";
import { Divider, InfoRow, SectionCard } from "@/components/ui/design";
import {
  ActionButton,
  Field,
  Line,
  Screen,
  Title,
} from "@/components/ui/kit";
import { formatCurrency } from "@/core/format";
import { useActionRunner } from "@/core/query/use-action-runner";
import { type Href, useRouter } from "expo-router";
import { Fragment } from "react";

import { CantidadDevolver } from "./components/cantidad-devolver";
import { DEVOLUCIONES_INVALIDATE, useDevolucionForm } from "./hooks";

/** Devolución de cliente: se busca la venta por factura y se indican cantidades. */
export function DevolucionCreateScreen() {
  const router = useRouter();
  const form = useDevolucionForm();
  const metodos = useMetodosCaja();
  const { busy, run } = useActionRunner(DEVOLUCIONES_INVALIDATE);
  const v = form.venta;

  const save = async () => {
    let createdId: string | undefined;
    const ok = await run(async () => {
      createdId = (await form.submit()).id;
    });
    if (ok && createdId)
      router.replace(`/(app)/devoluciones/${createdId}` as Href);
  };

  return (
    <Screen>
      <Title subtitle="El cliente devuelve productos de una venta.">
        Nueva devolución
      </Title>
      <SectionCard title="Factura de la venta" icon="search">
        <Field
          label="Número de factura"
          value={form.factura}
          onChange={form.setFactura}
          autoCapitalize="characters"
        />
        <ActionButton
          label="Cargar venta"
          busy={form.searching}
          disabled={!form.factura.trim()}
          onPress={() => void form.buscar()}
        />
        {form.lookupError ? <Line tone="error">{form.lookupError}</Line> : null}
      </SectionCard>
      {v && (
        <>
          <SectionCard title="Venta" icon="receipt-long">
            <InfoRow label="Factura" value={v.numeroFactura} />
            <InfoRow label="Cliente" value={v.clienteNombre || "Sin cliente"} />
            <InfoRow label="Almacén" value={v.almacenNombre || "—"} />
          </SectionCard>
          <SectionCard title="Cantidades a devolver" icon="assignment-return">
            {v.items.map((i, idx) => (
              <Fragment key={i.productoId}>
                {idx > 0 ? <Divider /> : null}
                <CantidadDevolver
                  item={i}
                  value={form.cantidades[i.productoId] ?? ""}
                  onChange={(t) => form.setCantidad(i.productoId, t)}
                />
              </Fragment>
            ))}
          </SectionCard>
          <SectionCard title="Detalles" icon="edit-note">
            <Field
              label="Motivo (opcional)"
              value={form.motivo}
              onChange={form.setMotivo}
              multiline
            />
            {form.conCaja ? (
              <ReembolsoFields
                metodos={metodos.options}
                metodoId={form.refundMethod}
                onMetodo={form.setRefundMethod}
                monto={form.refundAmount}
                onMonto={form.setRefundAmount}
                evaluado={{ error: null }}
              />
            ) : null}
          </SectionCard>
          {form.error ? <Line tone="error">{form.error}</Line> : null}
          <ActionButton
            label="Registrar devolución"
            variant="primary"
            busy={busy}
            disabled={!!form.error}
            confirm={{
              title: "Registrar devolución",
              message:
                `Se devolverán ${form.unidades} unidad(es) al inventario de ${v.almacenNombre || "la venta"}.` +
                (form.reembolso.reembolso
                  ? ` Se reembolsarán ${formatCurrency(form.reembolso.reembolso.monto)} desde tu caja.`
                  : "") +
                " ¿Continuar?",
            }}
            onPress={() => void save()}
          />
        </>
      )}
    </Screen>
  );
}
