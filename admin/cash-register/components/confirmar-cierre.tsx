import { Divider, SectionCard } from "@/components/ui/design";
import { ActionButton, Field, Line } from "@/components/ui/kit";
import { formatCurrency } from "@/core/format";
import { useActionRunner } from "@/core/query/use-action-runner";
import { useState } from "react";

import {
  confirmarCierreCaja,
  rechazarCierreCaja,
  type CajaSesion,
} from "../adapters";
import { CAJA_INVALIDATE } from "../hooks";

/**
 * El administrador confirma el cierre de un empleado (el efectivo contado pasa a la caja
 * general) o lo rechaza con un motivo (la caja vuelve a abrirse y el empleado lo ve).
 */
export function ConfirmarCierre({
  sesion,
  onListo,
}: {
  sesion: CajaSesion;
  onListo?: () => void;
}) {
  const { busy, run } = useActionRunner(CAJA_INVALIDATE);
  const [rechazando, setRechazando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const contado = formatCurrency(sesion.efectivoContado ?? 0);
  const nombre = sesion.usuarioNombre ?? "el empleado";

  const ejecutar = async (accion: () => Promise<unknown>) => {
    const ok = await run(accion);
    if (ok) onListo?.();
  };

  return (
    <SectionCard title="Confirmar cierre" icon="fact-check">
      <Line tone="secondary">
        {sesion.entregarAlConfirmar
          ? `Al confirmar, los ${contado} que contó ${nombre} pasan a la caja general.`
          : `Al confirmar, la caja de ${nombre} queda cerrada con ${contado}.`}
      </Line>
      {rechazando ? (
        <>
          <Field
            label="Motivo del rechazo"
            value={motivo}
            onChange={setMotivo}
            multiline
          />
          <Line tone="secondary">La caja vuelve a abrirse y el empleado ve este motivo.</Line>
          <Divider />
          <ActionButton
            label="Rechazar cierre"
            variant="danger"
            busy={busy}
            disabled={motivo.trim().length < 3}
            onPress={() => void ejecutar(() => rechazarCierreCaja(sesion.id, motivo))}
          />
          <ActionButton label="Cancelar" onPress={() => setRechazando(false)} />
        </>
      ) : (
        <>
          <ActionButton
            label="Confirmar cierre"
            variant="primary"
            busy={busy}
            confirm={{
              title: "Confirmar cierre",
              message: `Confirmas el cierre de ${nombre} con ${contado}. ¿Continuar?`,
              confirmText: "Confirmar",
            }}
            onPress={() => void ejecutar(() => confirmarCierreCaja(sesion.id))}
          />
          <ActionButton label="Rechazar" onPress={() => setRechazando(true)} />
        </>
      )}
    </SectionCard>
  );
}
