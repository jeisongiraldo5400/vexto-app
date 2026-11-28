import type { IconName, Tone } from "@/components/ui/design";

import type { Separado } from "../adapters";

/** Tono de la insignia: activo con saldo → pendiente, retirado → éxito, cancelado → error. */
export function tonoSeparado(s: Pick<Separado, "estado" | "saldoPendiente">): Tone {
  if (s.estado === "cancelado") return "error";
  if (s.estado === "entregado") return "success";
  return s.saldoPendiente > 0 ? "warning" : "info";
}

export function iconoSeparado(s: Pick<Separado, "estado">): IconName {
  if (s.estado === "cancelado") return "block";
  if (s.estado === "entregado") return "task-alt";
  return "bookmark-border";
}
