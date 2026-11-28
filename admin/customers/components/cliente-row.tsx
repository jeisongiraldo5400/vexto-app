import { ListCard } from "@/components/ui/design";

import { nombreCliente, type ClienteDetalle } from "../adapters";

/** Fila del directorio: nombre, documento, contacto y ciudad. */
export function ClienteRow({
  cliente: cl,
  onPress,
}: {
  cliente: ClienteDetalle;
  onPress?: () => void;
}) {
  const empresa = cl.tipoDocumento === "NIT";
  const contacto = [cl.telefono, cl.email].filter(Boolean).join(" · ");
  return (
    <ListCard
      label={nombreCliente(cl)}
      onPress={onPress}
      icon={empresa ? "business" : "person"}
      tone={empresa ? "info" : "brand"}
      title={nombreCliente(cl)}
      subtitle={`${cl.tipoDocumento} ${cl.numeroDocumento}`}
      meta={contacto || undefined}
      badge={cl.ciudad || undefined}
      badgeTone="neutral"
    />
  );
}
