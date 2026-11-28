import { Badge } from "@/components/ui/design";

export const CAJA_PRINCIPAL_LABEL = "Caja principal";

/** Insignia de la caja principal (la que recibe el efectivo de las demás). */
export function CajaPrincipalBadge() {
  return <Badge label={CAJA_PRINCIPAL_LABEL} tone="warning" />;
}
