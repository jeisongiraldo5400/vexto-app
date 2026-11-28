import type { Tone } from "@/components/ui/design";

/** Nombre visible de cada estado de la orden (el backend usa códigos en inglés). */
export const STATUS_LABEL: Record<string, string> = {
  RECEIVED: "Recibida",
  PENDING_DIAGNOSIS: "Pendiente diagnóstico",
  DIAGNOSING: "Diagnosticando",
  WAITING_CUSTOMER_APPROVAL: "Esperando aprobación",
  APPROVED: "Aprobada",
  WAITING_PART: "Esperando repuesto",
  READY_FOR_REPAIR: "Lista para reparar",
  IN_REPAIR: "En reparación",
  QUALITY_CONTROL: "Control de calidad",
  READY_FOR_PICKUP: "Lista para entregar",
  DELIVERED: "Entregada",
  WARRANTY_RETURN: "Retorno por garantía",
  CANCELLED: "Cancelada",
  NOT_REPAIRABLE: "No reparable",
  URGENT: "Urgente",
};

const STATUS_TONE: Record<string, Tone> = {
  READY_FOR_PICKUP: "success",
  DELIVERED: "success",
  APPROVED: "success",
  WAITING_PART: "warning",
  PENDING_DIAGNOSIS: "warning",
  WAITING_CUSTOMER_APPROVAL: "warning",
  WARRANTY_RETURN: "warning",
  IN_REPAIR: "info",
  DIAGNOSING: "info",
  QUALITY_CONTROL: "info",
  READY_FOR_REPAIR: "info",
  CANCELLED: "error",
  NOT_REPAIRABLE: "error",
  URGENT: "error",
};

/** Texto del botón que lleva la orden a cada estado. */
export const STATUS_ACTION: Record<string, string> = {
  PENDING_DIAGNOSIS: "Enviar a diagnóstico",
  DIAGNOSING: "Iniciar diagnóstico",
  WAITING_CUSTOMER_APPROVAL: "Esperar aprobación del cliente",
  APPROVED: "Marcar como aprobada",
  READY_FOR_REPAIR: "Lista para reparar",
  WAITING_PART: "Esperar repuesto",
  IN_REPAIR: "Iniciar reparación",
  QUALITY_CONTROL: "Enviar a control de calidad",
  READY_FOR_PICKUP: "Lista para entregar",
  DELIVERED: "Entregar equipo",
  WARRANTY_RETURN: "Registrar retorno por garantía",
  CANCELLED: "Cancelar orden",
  NOT_REPAIRABLE: "Marcar como no reparable",
};

export const PRIORITY_LABEL: Record<string, string> = {
  LOW: "Baja",
  NORMAL: "Normal",
  HIGH: "Alta",
  URGENT: "Urgente",
};

/** Estados de cotizaciones, repuestos, pagos, reclamos y fotos. */
export const MISC_LABEL: Record<string, string> = {
  DRAFT: "Borrador",
  SENT: "Enviada",
  APPROVED: "Aprobada",
  REJECTED: "Rechazada",
  EXPIRED: "Vencida",
  RESERVED: "Reservado",
  CONSUMED: "Consumido",
  RETURNED: "Devuelto",
  OPEN: "Abierto",
  RESOLVED: "Resuelto",
  completado: "Completado",
  revertido: "Revertido",
  pendiente: "Pendiente",
  anulado: "Anulado",
  PUBLIC: "Pública",
  INTERNAL: "Interna",
  OK: "Correcto",
  DAMAGED: "Dañado",
  NOT_TESTED: "No probado",
  NOT_APPLICABLE: "No aplica",
  LABOR: "Mano de obra",
  PART: "Repuesto",
  SERVICE: "Servicio",
  OTHER: "Otro",
};

const MISC_TONE: Record<string, Tone> = {
  DRAFT: "neutral",
  SENT: "info",
  APPROVED: "success",
  REJECTED: "error",
  EXPIRED: "warning",
  RESERVED: "warning",
  CONSUMED: "success",
  RETURNED: "neutral",
  OPEN: "warning",
  RESOLVED: "success",
  completado: "success",
  revertido: "error",
  anulado: "error",
  pendiente: "warning",
  OK: "success",
  DAMAGED: "error",
  NOT_TESTED: "neutral",
  NOT_APPLICABLE: "neutral",
};

export const statusLabel = (s: string) => STATUS_LABEL[s] ?? s;
export const statusTone = (s: string): Tone => STATUS_TONE[s] ?? "neutral";
export const statusAction = (s: string) => STATUS_ACTION[s] ?? statusLabel(s);
export const priorityLabel = (p: string) => PRIORITY_LABEL[p] ?? p;
export const miscLabel = (s: string) => MISC_LABEL[s] ?? s;
export const miscTone = (s: string): Tone => MISC_TONE[s] ?? "neutral";
