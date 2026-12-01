import { SectionCard } from "@/components/ui/design";
import { ActionButton, Field, Line } from "@/components/ui/kit";
import { ApiError } from "@/core/http/api-error";
import { useState } from "react";

import { MIN_MOTIVO_ANULACION, type Entrada } from "../adapters";
import { useAnularEntradaMutation } from "../hooks";

/** Anula la entrada: saca del stock lo que entró y elimina la compra asociada. */
export function AnularEntradaSection({ entrada }: { entrada: Entrada }) {
  const [motivo, setMotivo] = useState("");
  const mutation = useAnularEntradaMutation(entrada.id);
  const corto = motivo.trim().length < MIN_MOTIVO_ANULACION;
  return (
    <SectionCard title="Anular entrada" icon="block">
      <Line tone="secondary">
        {`Se sacarán del stock las ${entrada.unidades} unidad(es) que entraron${entrada.compraId ? " y se eliminará la compra asociada" : ""}. No se puede si la mercancía ya se vendió.`}
      </Line>
      <Field
        label="Motivo de la anulación"
        value={motivo}
        onChange={(v) => {
          setMotivo(v);
          mutation.reset();
        }}
        multiline
      />
      {motivo.trim() && corto ? (
        <Line tone="secondary">{`Escribe al menos ${MIN_MOTIVO_ANULACION} caracteres.`}</Line>
      ) : null}
      {mutation.error ? (
        <Line tone="error">
          {mutation.error instanceof ApiError && mutation.error.message
            ? mutation.error.message
            : "No se pudo anular la entrada."}
        </Line>
      ) : null}
      <ActionButton
        variant="danger"
        icon="block"
        label="Anular entrada"
        disabled={corto}
        busy={mutation.isPending}
        confirm={{
          title: "Anular entrada",
          message: `Se anulará la entrada ${entrada.numero} y se sacarán del stock ${entrada.unidades} unidad(es). ¿Continuar?`,
          confirmText: "Anular",
        }}
        onPress={() => mutation.mutate(motivo.trim(), { onSuccess: () => setMotivo("") })}
      />
    </SectionCard>
  );
}
