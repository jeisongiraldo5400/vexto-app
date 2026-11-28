import { ListCard } from "@/components/ui/design";
import { formatCurrency } from "@/core/format";
import { type Href, useRouter } from "expo-router";

import { formatFechaHora } from "../adapters";
import { useCajaAlertasQuery } from "../hooks";
import { Aviso, AvisoTexto } from "./aviso";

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
      <Aviso tone="warning" icon="warning-amber" title={titulo}>
        <AvisoTexto>Toca cada caja para revisarla o ajustarla.</AvisoTexto>
      </Aviso>
      {sesiones.map((s) => {
        const dif = s.diferencia ?? 0;
        return (
          <ListCard
            key={s.id}
            label={`Revisar la caja de ${s.usuarioNombre ?? "Cajero"}`}
            onPress={() => router.push(`/(app)/caja/${s.id}` as Href)}
            icon={dif < 0 ? "trending-down" : "trending-up"}
            tone={dif < 0 ? "error" : "warning"}
            title={s.usuarioNombre ?? "Cajero"}
            subtitle={`Cerró ${formatFechaHora(s.cerradaAt)}`}
            meta="Pendiente de revisión"
            badge={`${dif < 0 ? "Faltante" : "Sobrante"} ${formatCurrency(Math.abs(dif))}`}
            badgeTone={dif < 0 ? "error" : "warning"}
          />
        );
      })}
    </>
  );
}
