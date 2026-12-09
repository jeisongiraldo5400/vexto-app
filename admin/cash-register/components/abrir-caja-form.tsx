import { ChoiceField } from "@/admin/repairs/choice-field";
import { useAlmacenesQuery } from "@/admin/sales/hooks/use-almacenes-query";
import { SectionCard } from "@/components/ui/design";
import { ActionButton, Field, Line } from "@/components/ui/kit";
import { useActionRunner } from "@/core/query/use-action-runner";
import { getAlmacenPredeterminado } from "@/core/utils/almacen";
import { useEffect } from "react";

import { CAJA_INVALIDATE, useAbrirCajaForm } from "../hooks";

/**
 * Apertura de caja: un toque y abre en $0 (al cerrar, el efectivo pasa a la caja general).
 * La base y las observaciones son opcionales. La caja general se abre desde su pantalla.
 */
export function AbrirCajaForm() {
  const form = useAbrirCajaForm();
  const almacenes = useAlmacenesQuery();
  const { busy, run } = useActionRunner(CAJA_INVALIDATE);
  const { almacenId, setAlmacenId } = form;

  useEffect(() => {
    if (almacenId) return;
    const def = getAlmacenPredeterminado(almacenes.data);
    if (def) setAlmacenId(def.id);
  }, [almacenes.data, almacenId, setAlmacenId]);

  return (
    <SectionCard title="Abrir caja" icon="lock-open">
      <Line tone="secondary">
        Tu caja abre en $0. Si empiezas con efectivo en el cajón, escríbelo como base.
      </Line>
      <Field
        label="Base inicial (opcional)"
        kind="money"
        value={form.base}
        onChange={form.setBase}
      />
      <ChoiceField
        label="Almacén"
        value={form.almacenId}
        onChange={form.setAlmacenId}
        options={(almacenes.data ?? []).filter((a) => a.activo !== false)}
      />
      <Field
        label="Observaciones (opcional)"
        value={form.observaciones}
        onChange={form.setObservaciones}
        multiline
      />
      {form.base !== "" && form.error ? (
        <Line tone="error">{form.error}</Line>
      ) : null}
      {form.serverError ? <Line tone="error">{form.serverError}</Line> : null}
      <ActionButton
        label="Abrir caja"
        variant="primary"
        busy={busy}
        disabled={!!form.error}
        onPress={() => void run(form.submit)}
      />
    </SectionCard>
  );
}
