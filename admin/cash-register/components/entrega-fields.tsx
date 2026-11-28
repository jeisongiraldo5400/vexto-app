import { Field, Line } from "@/components/ui/kit";

import type { EntregaForm } from "../hooks";

/**
 * Monto (propuesto: todo el efectivo esperado) y, si se pide, observaciones de una
 * entrega a otra caja, con su validación y el rechazo del backend.
 */
export function EntregaFields({
  form,
  conObservaciones = true,
}: {
  form: EntregaForm;
  conObservaciones?: boolean;
}) {
  return (
    <>
      <Field
        label="Monto a entregar"
        kind="money"
        value={form.monto}
        onChange={form.setMonto}
      />
      {conObservaciones ? (
        <Field
          label="Observaciones de la entrega (opcional)"
          value={form.observaciones}
          onChange={form.setObservaciones}
          multiline
        />
      ) : null}
      {form.evaluacion.error ? (
        <Line tone="error">{form.evaluacion.error}</Line>
      ) : null}
      {form.serverError ? <Line tone="error">{form.serverError}</Line> : null}
    </>
  );
}
