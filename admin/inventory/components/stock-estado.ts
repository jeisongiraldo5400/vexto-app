import type { Tone } from "@/components/ui/design";

import type { StockItem } from "../adapters";

/** Agotado (sin disponible), Pocas unidades (en o bajo el mínimo) o Disponible. */
export function estadoStock(item: Pick<StockItem, "disponible" | "bajo">): { label: string; tone: Tone } {
  if (item.disponible <= 0) return { label: "Agotado", tone: "error" };
  if (item.bajo) return { label: "Pocas unidades", tone: "warning" };
  return { label: "Disponible", tone: "success" };
}
