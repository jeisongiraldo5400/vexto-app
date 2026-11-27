import { parseMonto } from "@/core/utils/money";

import {
  CATEGORIA_OTRO,
  type CrearMovimientoCajaPayload,
  type TipoMovimientoManual,
} from "./adapters";

export const MIN_MOTIVO_MOVIMIENTO = 3;
export const MAX_MOTIVO_MOVIMIENTO = 500;

/** Opciones de categoría: las configuradas por la empresa y siempre "Otro" al final. */
export function opcionesCategoria(nombres: string[]) {
  return [
    ...nombres
      .filter((n) => n.trim().toLowerCase() !== CATEGORIA_OTRO.toLowerCase())
      .map((n) => ({ id: n, nombre: n })),
    { id: CATEGORIA_OTRO, nombre: "Otro (escribir cuál)" },
  ];
}

export type EvaluacionMovimiento = {
  monto: number;
  esOtro: boolean;
  /** Error a mostrar mientras se escribe (no se avisa de campos aún vacíos). */
  error: string | null;
  /** Presente solo cuando el movimiento se puede registrar. */
  payload?: CrearMovimientoCajaPayload;
};

/**
 * Ingreso o retiro manual con las reglas del backend: categoría obligatoria; con
 * "Otro" el motivo es obligatorio (≥3), con otra categoría el detalle es opcional.
 * Es en efectivo (sin `metodoPagoId`) salvo que se indique otro medio.
 */
export function evaluarMovimiento(input: {
  tipo: TipoMovimientoManual;
  categoria: string;
  montoTexto: string;
  motivo: string;
  otroMedio: boolean;
  metodoId: string;
}): EvaluacionMovimiento {
  const monto = parseMonto(input.montoTexto);
  const esOtro = input.categoria === CATEGORIA_OTRO;
  const motivo = input.motivo.trim();
  const montoValido = monto > 0;
  const motivoCorto = motivo !== "" && motivo.length < MIN_MOTIVO_MOVIMIENTO;

  const error =
    input.montoTexto !== "" && !montoValido
      ? "Monto inválido."
      : motivoCorto
        ? esOtro
          ? `Escribe cuál fue (al menos ${MIN_MOTIVO_MOVIMIENTO} caracteres).`
          : `El detalle debe tener al menos ${MIN_MOTIVO_MOVIMIENTO} caracteres.`
        : motivo.length > MAX_MOTIVO_MOVIMIENTO
          ? `Máximo ${MAX_MOTIVO_MOVIMIENTO} caracteres.`
          : null;

  const completo =
    !error &&
    montoValido &&
    !!input.categoria &&
    (!esOtro || motivo !== "") &&
    (!input.otroMedio || !!input.metodoId);

  return {
    monto,
    esOtro,
    error,
    payload: completo
      ? {
          tipo: input.tipo,
          monto,
          categoria: input.categoria,
          ...(motivo ? { motivo } : {}),
          ...(input.otroMedio ? { metodoPagoId: input.metodoId } : {}),
        }
      : undefined,
  };
}
