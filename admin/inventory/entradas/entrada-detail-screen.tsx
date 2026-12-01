import { formatFechaHora } from "@/admin/cash-register/adapters";
import { HeroCard, HeroLine, InfoRow, SectionCard } from "@/components/ui/design";
import { Line, QueryState, Screen } from "@/components/ui/kit";
import { formatCurrency, formatDateLabel } from "@/core/format";
import { useLocalSearchParams } from "expo-router";

import { ESTADO_ENTRADA_LABEL } from "./adapters";
import { AnularEntradaSection } from "./components/anular-entrada-section";
import { EntradaItemsSection } from "./components/entrada-items-section";
import { useEntradaQuery, useEntradasPermisos } from "./hooks";

/** Detalle de una entrada de mercancía, con sus productos y la anulación. */
export function EntradaDetailScreen() {
  const { id, nueva } = useLocalSearchParams<{ id: string; nueva?: string }>();
  const permisos = useEntradasPermisos();
  const q = useEntradaQuery(id);
  const e = q.data;
  if (!e)
    return (
      <Screen>
        <QueryState isLoading={q.isLoading} error={q.error} onRetry={() => void q.refetch()} />
      </Screen>
    );

  const anulada = e.estado === "ANULADA";
  return (
    <Screen>
      {nueva && !anulada ? <Line tone="success">{`Entrada ${e.numero} registrada.`}</Line> : null}
      <HeroCard
        eyebrow="Entrada de mercancía"
        title={e.numero}
        amount={e.total !== null ? formatCurrency(e.total) : undefined}
        badge={ESTADO_ENTRADA_LABEL[e.estado]}
        tone={anulada ? "error" : "brand"}
      >
        <HeroLine icon="local-shipping">{e.proveedorNombre ?? "Sin proveedor"}</HeroLine>
        <HeroLine icon="event">{e.fechaDocumento ? formatDateLabel(e.fechaDocumento) : "—"}</HeroLine>
      </HeroCard>

      <SectionCard title="Datos de la entrada" icon="info-outline">
        <InfoRow label="Factura o remisión" value={e.numeroFactura ?? "—"} />
        <InfoRow label="Fecha del documento" value={e.fechaDocumento ? formatDateLabel(e.fechaDocumento) : "—"} />
        <InfoRow label="Almacén" value={e.almacenNombre ?? "—"} />
        <InfoRow label="Registró" value={e.usuarioNombre ?? "—"} />
        <InfoRow label="Registrada el" value={formatFechaHora(e.createdAt)} />
        {permisos.costos ? (
          <InfoRow label="Actualizó costos" value={e.actualizoCostos ? "Sí" : "No"} />
        ) : null}
        <InfoRow label="Compra asociada" value={e.compraId ? "Registrada en Finanzas" : "No"} />
        {e.observaciones ? <Line tone="secondary">{`Observaciones: ${e.observaciones}`}</Line> : null}
      </SectionCard>

      {anulada ? (
        <SectionCard title="Anulación" icon="block">
          <InfoRow label="Anuló" value={e.anuladaPorNombre ?? "—"} />
          <InfoRow label="Fecha" value={formatFechaHora(e.anuladaAt)} />
          {e.motivoAnulacion ? <Line tone="secondary">{`Motivo: ${e.motivoAnulacion}`}</Line> : null}
        </SectionCard>
      ) : null}

      <EntradaItemsSection entrada={e} />

      {!anulada && permisos.anular ? <AnularEntradaSection entrada={e} /> : null}
    </Screen>
  );
}
