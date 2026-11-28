import type { Tone } from "@/components/ui/design";

/** Tono del estado de un crédito o de una cuota. */
export function tonoEstadoCredito(estado: string): Tone {
  switch (estado) {
    case "pagado":
    case "pagada":
      return "success";
    case "cancelado":
    case "cancelada":
    case "vencida":
    case "vencido":
      return "error";
    case "parcial":
      return "info";
    default:
      return "warning";
  }
}

const ESTADO_CUOTA_LABEL: Record<string, string> = {
  pendiente: "Pendiente",
  parcial: "Parcial",
  pagada: "Pagada",
  pagado: "Pagada",
  vencida: "Vencida",
};

export function estadoCuotaLabel(estado: string) {
  return ESTADO_CUOTA_LABEL[estado] ?? estado;
}
