import { formatCurrency } from "@/core/format";
import { ApiError } from "@/core/http/api-error";
import { parseMonto } from "@/core/utils/money";

import type { CajaAbierta, EntregarCajaPayload } from "./adapters";

export const MAX_OBSERVACIONES_ENTREGA = 300;

/** Nombre con el que se muestra una caja de destino ("la caja de Ana"). */
export function nombreCaja(c: Pick<CajaAbierta, "usuarioNombre"> | null | undefined) {
  return c?.usuarioNombre?.trim() || "otro cajero";
}

/** Destinos de una entrega: las cajas abiertas menos la que entrega (la principal primero). */
export function destinosEntrega(abiertas: CajaAbierta[], origenId: string) {
  const otras = abiertas.filter((c) => c.id !== origenId);
  return [
    ...otras.filter((c) => c.esPrincipal),
    ...otras.filter((c) => !c.esPrincipal),
  ];
}

/** Destino propuesto: la caja principal o, si solo hay una caja, esa. */
export function destinoPredeterminado(destinos: CajaAbierta[]) {
  return (
    destinos.find((c) => c.esPrincipal)?.id ??
    (destinos.length === 1 ? destinos[0].id : "")
  );
}

export type EvaluacionEntrega = {
  monto: number;
  /** Error a mostrar mientras se escribe. */
  error: string | null;
  /** Presente solo cuando la entrega se puede registrar. */
  payload?: EntregarCajaPayload;
};

/** Entrega: destino elegido y 0 < monto ≤ efectivo esperado de la caja que entrega. */
export function evaluarEntrega(input: {
  destinoId: string;
  montoTexto: string;
  esperado: number;
  observaciones?: string;
}): EvaluacionEntrega {
  const monto = parseMonto(input.montoTexto);
  const obs = (input.observaciones ?? "").trim();
  const error =
    input.montoTexto.trim() === ""
      ? "Indica cuánto efectivo vas a entregar."
      : !(monto > 0)
        ? "El monto debe ser mayor a cero."
        : monto > input.esperado
          ? `No puedes entregar más del efectivo de la caja (${formatCurrency(Math.max(0, input.esperado))}).`
          : obs.length > MAX_OBSERVACIONES_ENTREGA
            ? `Las observaciones admiten máximo ${MAX_OBSERVACIONES_ENTREGA} caracteres.`
            : !input.destinoId
              ? "Elige la caja que recibe el efectivo."
              : null;
  return {
    monto,
    error,
    payload: error
      ? undefined
      : {
          destinoSesionId: input.destinoId,
          monto,
          ...(obs ? { observaciones: obs } : {}),
        },
  };
}

/** Mensaje claro para los rechazos conocidos de una entrega; `null` si no es uno de ellos. */
export function mensajeErrorEntrega(e: unknown): string | null {
  if (!(e instanceof ApiError)) return null;
  switch (e.code) {
    case "CAJA_EFECTIVO_INSUFICIENTE": {
      const disponible = Number(e.details?.disponible);
      return Number.isFinite(disponible)
        ? `No hay suficiente efectivo en la caja: hay ${formatCurrency(disponible)} disponibles.`
        : "No hay suficiente efectivo en la caja para esa entrega.";
    }
    case "CAJA_ENTREGA_INVALIDA":
      return "Elige otra caja para entregar el efectivo.";
    case "CAJA_SESION_AJENA":
      return "Solo puedes entregar el efectivo de tu propia caja.";
    case "CAJA_SESION_NO_ABIERTA":
      return `${(e.message || "La caja ya no está abierta").replace(/\.$/, "")}. Actualiza la lista y elige otra caja.`;
    default:
      return null;
  }
}

/** Mensaje claro para los rechazos de abrir la caja principal; `null` si no es uno de ellos. */
export function mensajeErrorApertura(e: unknown): string | null {
  if (!(e instanceof ApiError)) return null;
  if (e.code === "CAJA_PRINCIPAL_SOLO_ADMIN")
    return "Solo un administrador puede abrir la caja principal. Abre una caja normal.";
  if (e.code === "CAJA_PRINCIPAL_YA_ABIERTA")
    return (
      e.message ||
      "Ya hay una caja principal abierta. Ciérrala o abre una caja normal."
    );
  return null;
}
