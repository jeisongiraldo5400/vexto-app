import { InfoRow } from "@/components/ui/design";
import { ActionButton, Field, Line, useThemeColors } from "@/components/ui/kit";
import { Radius, Spacing } from "@/constants/theme";
import { View } from "react-native";
import { formatCurrency } from "@/core/format";
import { useActionRunner } from "@/core/query/use-action-runner";

import type { CajaSesion } from "../adapters";
import { etiquetaDiferencia } from "../cierre";
import { CAJA_INVALIDATE, useAjustarCierreForm } from "../hooks";
import { DiferenciaBox } from "./diferencia-box";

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
  const c = useThemeColors();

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
      <View
        style={{
          gap: Spacing.sm,
          padding: Spacing.md,
          borderRadius: Radius.md,
          borderWidth: 1,
          borderStyle: "dashed",
          borderColor: c.border,
        }}
      >
        <InfoRow label="Efectivo esperado" value={formatCurrency(esperado)} />
        <InfoRow
          label="Contado registrado"
          value={formatCurrency(sesion.efectivoContado ?? 0)}
        />
      </View>
      <Field
        label="Efectivo real contado"
        kind="money"
        value={form.contado}
        onChange={form.setContado}
      />
      {ev.diferencia != null && ev.tipo ? (
        <DiferenciaBox label="Nueva diferencia" diferencia={ev.diferencia} />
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
