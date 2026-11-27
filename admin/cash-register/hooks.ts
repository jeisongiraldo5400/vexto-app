import { useSessionQueryEnabled } from "@/admin/auth/hooks/use-session-query-enabled";
import { useAuthStore } from "@/admin/auth/store/auth-store";
import { useMetodosAbono } from "@/admin/credits/hooks";
import {
  CAJA_QUERY_KEY,
  cajaHabilitada,
  puedeUsarCaja,
} from "@/core/caja/caja-guard";
import { ApiError } from "@/core/http/api-error";
import { canAccess } from "@/core/permissions";
import type { AuthUser } from "@/core/types";
import { formatMontoInput, parseMonto } from "@/core/utils/money";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import {
  abrirCaja,
  ajustarCierreCaja,
  cerrarCaja,
  crearMovimientoCaja,
  fetchCajaActual,
  fetchCajaAlertas,
  fetchCajaCategorias,
  fetchCajaResumen,
  fetchCajaSesiones,
  type CajaSesionConResumen,
  type CajaSesionesFiltros,
  type TipoMovimientoManual,
} from "./adapters";
import { evaluarAjuste, evaluarCierre } from "./cierre";
import { metodosDeCaja } from "./cobro";
import { evaluarMovimiento } from "./movimiento";

export { MIN_MOTIVO_MOVIMIENTO } from "./movimiento";

/** Toda operación de caja cambia la sesión actual, el arqueo y el historial. */
export const CAJA_INVALIDATE = [[...CAJA_QUERY_KEY]];

/** Códigos con los que el backend rechaza un cierre por datos del arqueo. */
const ERRORES_DE_ARQUEO = new Set([
  "CAJA_OBSERVACIONES_REQUERIDAS",
  "CAJA_DENOMINACIONES_NO_COINCIDEN",
]);

/** Caja abierta del usuario con su arqueo en vivo. */
export function useCajaActualQuery() {
  const empresaId = useAuthStore((s) => s.empresaId);
  const user = useAuthStore((s) => s.user);
  const enabled = useSessionQueryEnabled();
  return useQuery({
    queryKey: [...CAJA_QUERY_KEY, empresaId, "actual"],
    queryFn: fetchCajaActual,
    enabled: enabled && puedeUsarCaja(user),
    // El arqueo cambia con cada cobro: nunca se sirve de caché al volver a la pantalla.
    staleTime: 0,
  });
}

/**
 * Estado de la caja para los flujos de cobro. `bloqueaCobro` solo es `true` cuando
 * se sabe con certeza que el módulo está activo y el usuario no tiene caja abierta;
 * sin permisos de caja no se puede consultar y decide el backend (`CAJA_NO_ABIERTA`).
 */
export function useCajaStatus() {
  const user = useAuthStore((s) => s.user);
  const habilitada = cajaHabilitada(user);
  const consultable = puedeUsarCaja(user);
  const q = useCajaActualQuery();
  const sesion = q.data?.sesion ?? null;
  return {
    habilitada,
    consultable,
    isLoading: consultable && q.isLoading,
    sesion,
    abierta: !!sesion,
    bloqueaCobro: habilitada && consultable && q.isSuccess && !sesion,
    refetch: q.refetch,
  };
}
export type CajaStatus = ReturnType<typeof useCajaStatus>;

export function useCajaResumenQuery(id: string) {
  const empresaId = useAuthStore((s) => s.empresaId);
  const enabled = useSessionQueryEnabled();
  return useQuery({
    queryKey: [...CAJA_QUERY_KEY, empresaId, "resumen", id],
    queryFn: () => fetchCajaResumen(id),
    enabled: enabled && !!id,
    staleTime: 0,
  });
}

export function useCajaSesionesQuery(
  filtros: CajaSesionesFiltros,
  page: number,
) {
  const empresaId = useAuthStore((s) => s.empresaId);
  const enabled = useSessionQueryEnabled();
  return useQuery({
    queryKey: [...CAJA_QUERY_KEY, empresaId, "sesiones", filtros, page],
    queryFn: () => fetchCajaSesiones(filtros, page),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}

/**
 * Métodos con los que se puede mover dinero de caja (cobros, ingresos, retiros,
 * reembolsos). Solo se consultan si la empresa usa el módulo caja.
 */
export function useMetodosCaja() {
  const q = useMetodosAbono(cajaHabilitada(useAuthStore((s) => s.user)));
  return { ...q, options: metodosDeCaja(q.options) };
}

/** Apertura: base inicial (0 permitido), almacén y observaciones opcionales. */
export function useAbrirCajaForm() {
  const [base, setBase] = useState("");
  const [almacenId, setAlmacenId] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const baseNum = parseMonto(base);
  const error =
    base.trim() === ""
      ? "Indica la base inicial (usa 0 si abres sin efectivo)."
      : !Number.isFinite(baseNum)
        ? "Base inicial inválida."
        : observaciones.trim().length > 500
          ? "Las observaciones admiten máximo 500 caracteres."
          : null;
  const submit = () => {
    if (error) throw new Error(error);
    return abrirCaja({
      baseInicial: baseNum,
      ...(almacenId ? { almacenId } : {}),
      ...(observaciones.trim() ? { observaciones: observaciones.trim() } : {}),
    });
  };
  return {
    base,
    setBase,
    baseNum,
    almacenId,
    setAlmacenId,
    observaciones,
    setObservaciones,
    error,
    submit,
  };
}

/** Categorías activas de ingresos o retiros (configurables por empresa). */
export function useCajaCategoriasQuery(tipo: TipoMovimientoManual) {
  const empresaId = useAuthStore((s) => s.empresaId);
  const enabled = useSessionQueryEnabled();
  return useQuery({
    queryKey: [...CAJA_QUERY_KEY, empresaId, "categorias", tipo],
    queryFn: () => fetchCajaCategorias(tipo),
    enabled,
  });
}

/** Supervisores (`caja:ver` o `caja:aprobar`): ven las alertas de diferencias. */
export function puedeVerAlertas(user: AuthUser | null) {
  return canAccess(user, "caja", "caja:ver", "caja:aprobar");
}

/** Cajas cerradas sin revisar con diferencia mayor al umbral de la empresa. */
export function useCajaAlertasQuery() {
  const empresaId = useAuthStore((s) => s.empresaId);
  const user = useAuthStore((s) => s.user);
  const enabled = useSessionQueryEnabled();
  return useQuery({
    queryKey: [...CAJA_QUERY_KEY, empresaId, "alertas"],
    queryFn: fetchCajaAlertas,
    enabled: enabled && puedeVerAlertas(user),
    staleTime: 0,
  });
}

/**
 * Ingreso o retiro manual de la caja abierta: categoría (o "Otro" con motivo),
 * monto y, si no fue en efectivo, el medio. Un retiro en efectivo mayor a lo que
 * hay en el cajón (`CAJA_EFECTIVO_INSUFICIENTE`) se explica en el formulario.
 */
export function useMovimientoCajaForm() {
  const [tipo, setTipoState] = useState<TipoMovimientoManual>("INGRESO");
  const [categoria, setCategoria] = useState("");
  const [amount, setAmount] = useState("");
  const [motivo, setMotivo] = useState("");
  const [otroMedio, setOtroMedioState] = useState(false);
  const [metodoId, setMetodoId] = useState("");
  const [serverError, setServerError] = useState<string | null>(null);

  const evaluacion = evaluarMovimiento({
    tipo,
    categoria,
    montoTexto: amount,
    motivo,
    otroMedio,
    metodoId,
  });

  // Las categorías dependen del tipo: al cambiarlo se elige de nuevo.
  const setTipo = (t: TipoMovimientoManual) => {
    if (t !== tipo) setCategoria("");
    setTipoState(t);
    setServerError(null);
  };
  const setOtroMedio = (v: boolean) => {
    setOtroMedioState(v);
    if (!v) setMetodoId("");
    setServerError(null);
  };

  /** Devuelve el movimiento creado, o `null` si no había efectivo suficiente. */
  const submit = async () => {
    if (!evaluacion.payload)
      throw new Error(evaluacion.error ?? "Completa el movimiento.");
    setServerError(null);
    try {
      const res = await crearMovimientoCaja(evaluacion.payload);
      setAmount("");
      setMotivo("");
      setCategoria("");
      return res;
    } catch (e) {
      if (e instanceof ApiError && e.code === "CAJA_EFECTIVO_INSUFICIENTE") {
        setServerError(e.message);
        return null;
      }
      throw e;
    }
  };

  return {
    tipo,
    setTipo,
    categoria,
    setCategoria: (c: string) => {
      setCategoria(c);
      setServerError(null);
    },
    amount,
    setAmount: (v: string) => {
      setAmount(v);
      setServerError(null);
    },
    motivo,
    setMotivo,
    otroMedio,
    setOtroMedio,
    metodoId,
    setMetodoId,
    evaluacion,
    serverError,
    submit,
  };
}

/** Ajuste de un cierre: propone el esperado y muestra la diferencia en vivo. */
export function useAjustarCierreForm(sesionId: string, esperado: number) {
  const [contado, setContado] = useState(() => formatMontoInput(esperado));
  const [motivo, setMotivo] = useState("");
  const evaluacion = evaluarAjuste({ esperado, contadoTexto: contado, motivo });
  const submit = () => {
    if (!evaluacion.payload)
      throw new Error(evaluacion.error ?? "Ajuste inválido");
    return ajustarCierreCaja(sesionId, evaluacion.payload);
  };
  return { contado, setContado, motivo, setMotivo, evaluacion, submit };
}

/**
 * Arqueo de cierre. `esperado` es el efectivo esperado en vivo; el backend lo
 * recalcula al cerrar, así que un rechazo por arqueo (`serverError`) se muestra en
 * el formulario para corregir sin perder lo contado.
 */
export function useCerrarCajaForm(sesionId: string, esperado: number) {
  // Arranca con lo que calculó el sistema; el cajero solo lo cambia si al contar hay diferencia.
  const [contado, setContado] = useState(() => formatMontoInput(esperado));
  const [observaciones, setObservaciones] = useState("");
  const [serverError, setServerError] = useState<string | null>(null);

  const evaluacion = evaluarCierre({
    esperado,
    contadoTexto: contado,
    usarDenominaciones: false,
    conteo: {},
    observaciones,
  });

  /** Devuelve la caja cerrada, o `null` si el backend rechazó el arqueo. */
  const submit = async (): Promise<CajaSesionConResumen | null> => {
    if (!evaluacion.payload)
      throw new Error(evaluacion.error ?? "Arqueo inválido");
    setServerError(null);
    try {
      return await cerrarCaja(sesionId, evaluacion.payload);
    } catch (e) {
      if (e instanceof ApiError && e.code && ERRORES_DE_ARQUEO.has(e.code)) {
        setServerError(
          e.code === "CAJA_OBSERVACIONES_REQUERIDAS"
            ? "El efectivo esperado cambió mientras contabas y ahora hay diferencia. Revisa el arqueo actualizado y explica la diferencia en las observaciones."
            : "La suma de las denominaciones no coincide con el efectivo contado. Revisa las cantidades.",
        );
        return null;
      }
      throw e;
    }
  };

  return {
    contado,
    setContado,
    observaciones,
    setObservaciones,
    evaluacion,
    serverError,
    submit,
  };
}
export type CerrarCajaForm = ReturnType<typeof useCerrarCajaForm>;
