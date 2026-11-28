import { EmptyState, ListCard } from "@/components/ui/design";
import { QueryState } from "@/components/ui/kit";
import { View } from "react-native";

import { formatFechaHora, type CajaAbierta } from "../adapters";
import { nombreCaja } from "../entrega";
import { CAJA_PRINCIPAL_LABEL } from "./caja-principal-badge";

/** Sucursal y almacén de una caja de destino. */
function detalleCaja(c: CajaAbierta) {
  return [c.sucursalNombre, c.almacenNombre].filter(Boolean).join(" · ");
}

/**
 * Cajas abiertas que pueden recibir el efectivo, como opciones seleccionables (la
 * principal primero). Sin otras cajas abiertas muestra un estado vacío.
 */
export function DestinosEntrega({
  destinos,
  value,
  onChange,
  isLoading,
  error,
  onRetry,
}: {
  destinos: CajaAbierta[];
  value: string;
  onChange: (id: string) => void;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
}) {
  if (isLoading || error)
    return <QueryState isLoading={isLoading} error={error} onRetry={onRetry} />;
  if (destinos.length === 0)
    return (
      <EmptyState
        icon="point-of-sale"
        title="No hay otra caja abierta"
        subtitle="Para entregar el efectivo, la caja que lo recibe (por ejemplo, la caja principal del administrador) debe estar abierta."
      />
    );
  return (
    <View style={{ gap: 10 }}>
      {destinos.map((d) => (
        <ListCard
          key={d.id}
          icon={d.esPrincipal ? "account-balance" : "point-of-sale"}
          tone={d.esPrincipal ? "warning" : "brand"}
          title={nombreCaja(d)}
          subtitle={detalleCaja(d) || undefined}
          meta={`Abierta ${formatFechaHora(d.abiertaAt)}`}
          badge={d.esPrincipal ? CAJA_PRINCIPAL_LABEL : undefined}
          badgeTone="warning"
          label={`Caja de ${nombreCaja(d)}${d.esPrincipal ? ` (${CAJA_PRINCIPAL_LABEL})` : ""}`}
          selected={d.id === value}
          onPress={() => onChange(d.id)}
        />
      ))}
    </View>
  );
}
