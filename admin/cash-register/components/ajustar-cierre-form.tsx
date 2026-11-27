import { ActionButton, Card, Field, Line } from "@/components/ui/kit";
import { formatCurrency } from "@/core/format";
import { useActionRunner } from "@/core/query/use-action-runner";

import type { CajaSesion } from "../adapters";
import { etiquetaDiferencia } from "../cierre";
import { CAJA_INVALIDATE, useAjustarCierreForm } from "../hooks";

const TONO = { cuadrada: "success", sobrante: "warning", faltante: "error" } as const;

/**
 * Ajuste de un cierre por el supervisor: corrige el efectivo contado (el cajero lo
 * digitó mal). El esperado no cambia y queda registro del original y del motivo.
 */
export function AjustarCierreForm({
  sesion,
  esperado,
  onDone,
}: {
  sesion: CajaSesion;
  esperado: number;
  onDone: () => void;
}) {
  const form = useAjustarCierreForm(sesion.id, esperado);
  const { busy, run } = useActionRunner(CAJA_INVALIDATE);
  const ev = form.evaluacion;

  const guardar = async () => {
    if (await run(form.submit)) onDone();
  };

  return (
    <>
      <Line tone="secondary">
        Corrige el efectivo contado si el cajero lo registró mal. El efectivo
        esperado no cambia y queda registro del valor original, de quién ajustó
        y por qué.
      </Line>
      <Card>
        <Line>{`Efectivo esperado: ${formatCurrency(esperado)}`}</Line>
        <Line>
          {`Contado registrado: ${formatCurrency(sesion.efectivoContado ?? 0)}`}
        </Line>
      </Card>
      <Field
        label="Efectivo real contado"
        kind="money"
        value={form.contado}
        onChange={form.setContado}
      />
      {ev.diferencia != null && ev.tipo ? (
        <Line bold tone={TONO[ev.tipo]}>
          {`Nueva diferencia: ${etiquetaDiferencia(ev.diferencia)}`}
        </Line>
      ) : null}
      <Field
        label="Motivo del ajuste"
        value={form.motivo}
        onChange={form.setMotivo}
        multiline
      />
      {ev.error ? <Line tone="error">{ev.error}</Line> : null}
      <ActionButton
        label="Guardar ajuste"
        variant="primary"
        busy={busy}
        disabled={!ev.payload}
        confirm={{
          title: "Ajustar cierre",
          message: `Contado ${formatCurrency(Number.isFinite(ev.contado) ? ev.contado : 0)} · ${ev.diferencia != null ? etiquetaDiferencia(ev.diferencia) : ""}. ¿Guardar el ajuste?`,
          confirmText: "Guardar ajuste",
        }}
        onPress={() => void guardar()}
      />
      <ActionButton label="Cancelar ajuste" onPress={onDone} />
    </>
  );
}
