import { Card, Line } from "@/components/ui/kit";
import { formatCurrency } from "@/core/format";
import { type Href, useRouter } from "expo-router";

import { formatFechaHora } from "../adapters";
import { useCajaAlertasQuery } from "../hooks";

/**
 * Aviso a supervisores: cajas cerradas y sin revisar cuyo faltante o sobrante supera
 * el umbral de la empresa. Cada una abre su detalle para revisarla o ajustarla.
 */
export function AlertasCaja() {
  const router = useRouter();
  const { data } = useCajaAlertasQuery();
  if (!data || data.sesiones.length === 0) return null;
  const { sesiones, umbral } = data;
  const titulo =
    (sesiones.length === 1
      ? "1 caja cerró con una diferencia"
      : `${sesiones.length} cajas cerraron con diferencias`) +
    (umbral > 0 ? ` mayores a ${formatCurrency(umbral)}` : "") +
    " y no se han revisado";
  return (
    <>
      <Line bold tone="warning">
        {titulo}
      </Line>
      {sesiones.map((s) => {
        const dif = s.diferencia ?? 0;
        return (
          <Card
            key={s.id}
            label={`Revisar la caja de ${s.usuarioNombre ?? "Cajero"}`}
            onPress={() => router.push(`/(app)/caja/${s.id}` as Href)}
          >
            <Line bold>{s.usuarioNombre ?? "Cajero"}</Line>
            <Line tone="secondary">{`Cerró ${formatFechaHora(s.cerradaAt)}`}</Line>
            <Line bold tone={dif < 0 ? "error" : "warning"}>
              {`${dif < 0 ? "Faltante" : "Sobrante"} ${formatCurrency(Math.abs(dif))}`}
            </Line>
            <Line tone="secondary">Toca para revisarla o ajustarla.</Line>
          </Card>
        );
      })}
    </>
  );
}
