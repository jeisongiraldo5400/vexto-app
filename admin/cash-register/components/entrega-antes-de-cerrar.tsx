import { SectionCard } from "@/components/ui/design";
import { Line } from "@/components/ui/kit";
import { formatCurrency } from "@/core/format";

import type { CajaAbierta } from "../adapters";
import { nombreCaja } from "../entrega";
import type { EntregaForm } from "../hooks";
import { Aviso, AvisoTexto } from "./aviso";
import { DestinosEntrega } from "./destinos-entrega";
import { EntregaFields } from "./entrega-fields";
import { SwitchRow } from "./switch-row";

export type EntregaRealizada = {
  monto: number;
  destino: string;
  /** Efectivo esperado de la caja después de la entrega (según el backend). */
  esperado: number;
};

/**
 * Opción del cierre para entregar el efectivo a otra caja (p. ej. la principal) antes
 * de cerrar: destino y monto (por defecto todo el esperado) con el resultado previsto.
 * Si la entrega ya se hizo y el cierre falló después, solo lo informa.
 */
export function EntregaAntesDeCerrar({
  activo,
  onActivo,
  realizada,
  form,
  destinos,
  esperado,
  isLoading,
  error,
  onRetry,
}: {
  activo: boolean;
  onActivo: (v: boolean) => void;
  realizada: EntregaRealizada | null;
  form: EntregaForm;
  destinos: CajaAbierta[];
  /** Efectivo esperado antes de la entrega. */
  esperado: number;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
}) {
  if (realizada)
    return (
      <Aviso
        tone="success"
        icon="swap-horiz"
        title={`Entregaste ${formatCurrency(realizada.monto)} a la caja de ${realizada.destino}`}
      >
        <AvisoTexto>
          {`La caja quedó con ${formatCurrency(realizada.esperado)} en efectivo. Termina el cierre.`}
        </AvisoTexto>
      </Aviso>
    );
  const ev = form.evaluacion;
  return (
    <SectionCard title="Entregar a otra caja" icon="swap-horiz">
      <SwitchRow
        icon="swap-horiz"
        label="Entregar el efectivo a otra caja antes de cerrar"
        value={activo}
        onChange={onActivo}
      />
      {activo ? (
        <>
          <DestinosEntrega
            destinos={destinos}
            value={form.destinoId}
            onChange={form.setDestinoId}
            isLoading={isLoading}
            error={error}
            onRetry={onRetry}
          />
          {destinos.length > 0 ? (
            <>
              <EntregaFields form={form} conObservaciones={false} />
              {ev.payload ? (
                <Line tone="secondary" bold>
                  {`Se entregarán ${formatCurrency(ev.monto)} a la caja de ${nombreCaja(form.destino)} y la caja quedará con ${formatCurrency(esperado - ev.monto)}`}
                </Line>
              ) : null}
            </>
          ) : null}
        </>
      ) : null}
    </SectionCard>
  );
}
