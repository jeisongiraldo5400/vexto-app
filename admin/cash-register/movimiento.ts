import { ApiError } from "@/core/http/api-error";
import { parseMonto } from "@/core/utils/money";

import {
  CATEGORIA_OTRO,
  type CajaCategoria,
  type CajaMovimiento,
  type CrearMovimientoCajaPayload,
  type RegistraComo,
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

/** Cómo se registrará el retiro con esa categoría (gasto, compra o `null`: retiro). */
export function registraComoDe(
  tipo: TipoMovimientoManual,
  categoria: string,
  categorias: Pick<CajaCategoria, "nombre" | "registraComo">[],
): RegistraComo | null {
  if (tipo !== "RETIRO" || !categoria) return null;
  return categorias.find((c) => c.nombre === categoria)?.registraComo ?? null;
}

/** Nombre del registro en minúscula y su artículo ("un gasto", "una compra"). */
export function nombreRegistro(
  tipo: TipoMovimientoManual,
  registraComo: RegistraComo | null,
  /** Retiro sin categoría elegida: aún puede ser gasto, compra o retiro. */
  sinCategoria = false,
): { nombre: string; articulo: "un" | "una" } {
  if (tipo === "INGRESO") return { nombre: "ingreso", articulo: "un" };
  if (registraComo === "GASTO") return { nombre: "gasto", articulo: "un" };
  if (registraComo === "COMPRA") return { nombre: "compra", articulo: "una" };
  return { nombre: sinCategoria ? "gasto o retiro" : "retiro", articulo: "un" };
}

/** Aviso bajo la categoría: el retiro queda como gasto o compra en Finanzas. */
export function notaRegistraComo(
  registraComo: RegistraComo | null,
  otroMedio: boolean,
): string | null {
  if (!registraComo) return null;
  const que = registraComo === "COMPRA" ? "compra" : "gasto";
  return otroMedio
    ? `Se registrará como ${que} en Finanzas, pagado con el medio elegido.`
    : `Se registrará como ${que} en Finanzas y se resta del efectivo.`;
}

/** Confirmación tras registrar, según cómo lo guardó el backend (`referenciaTipo`). */
export function avisoMovimientoRegistrado(
  m: Pick<CajaMovimiento, "tipo" | "referenciaTipo">,
): string {
  if (m.referenciaTipo === "GASTO") return "Gasto registrado";
  if (m.referenciaTipo === "COMPRA") return "Compra registrada";
  return m.tipo === "INGRESO" ? "Ingreso registrado" : "Retiro registrado";
}

/** Mensaje claro para los rechazos al anular un gasto o compra de la caja. */
export function mensajeErrorAnularEgreso(
  e: unknown,
  tipo: RegistraComo,
): string | null {
  if (!(e instanceof ApiError)) return null;
  const nombre = tipo === "COMPRA" ? "esta compra" : "este gasto";
  if (e.code === "CAJA_SESION_AJENA" || e.status === 403)
    return `Solo quien registró ${nombre} puede ${tipo === "COMPRA" ? "anularla" : "anularlo"} desde la caja.`;
  if (e.code === "CAJA_SESION_NO_ABIERTA" || e.status === 409)
    return `La caja ya está cerrada: ${nombre} solo se puede corregir desde Finanzas.`;
  if (e.code === "CAJA_EGRESO_NO_ENCONTRADO" || e.status === 404)
    return `No se encontró ${nombre}; puede que ya se haya anulado. Actualiza el arqueo.`;
  return null;
}
