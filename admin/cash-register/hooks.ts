import { useSessionQueryEnabled } from "@/admin/auth/hooks/use-session-query-enabled";
import { useAuthStore } from "@/admin/auth/store/auth-store";
import { useMetodosAbono } from "@/admin/credits/hooks";
import { esAdministrador } from "@/admin/sales-history/adapters";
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
  entregarCaja,
  fetchCajaActual,
  fetchCajaGeneral,
  fetchCajasAbiertas,
  fetchCajaAlertas,
  fetchCajaCategorias,
  fetchCajaResumen,
  fetchCajaSesiones,
  type CajaAbierta,
  type CajaSesionConResumen,
  type CajaSesionesFiltros,
  type TipoMovimientoManual,
} from "./adapters";
import { evaluarAjuste, evaluarCierre } from "./cierre";
import { metodosDeCaja } from "./cobro";
import {
  destinoPredeterminado,
  evaluarEntrega,
  mensajeErrorApertura,
  mensajeErrorEntrega,
} from "./entrega";
import { avisoMovimientoRegistrado, evaluarMovimiento } from "./movimiento";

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
  const [esPrincipal, setEsPrincipalState] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const baseNum = parseMonto(base);
  // Vacía: abre en $0 (o la caja general con el saldo de su último cierre).
  const error =
    base.trim() !== "" && !Number.isFinite(baseNum)
        ? "Base inicial inválida."
        : observaciones.trim().length > 500
          ? "Las observaciones admiten máximo 500 caracteres."
          : null;
  /** Devuelve la caja abierta, o `null` si se rechazó la caja principal. */
  const submit = async (): Promise<CajaSesionConResumen | null> => {
    if (error) throw new Error(error);
    setServerError(null);
    try {
      return await abrirCaja({
        ...(base.trim() === "" ? {} : { baseInicial: baseNum }),
        ...(almacenId ? { almacenId } : {}),
        ...(observaciones.trim() ? { observaciones: observaciones.trim() } : {}),
        ...(esPrincipal ? { esPrincipal: true } : {}),
      });
    } catch (e) {
      const mensaje = mensajeErrorApertura(e);
      if (!mensaje) throw e;
      setServerError(mensaje);
      return null;
    }
  };
  return {
    esPrincipal,
    setEsPrincipal: (v: boolean) => {
      setEsPrincipalState(v);
      setServerError(null);
    },
    serverError,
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

/** Administrador de la empresa: puede abrir la caja principal (`CAJA_PRINCIPAL_SOLO_ADMIN`). */
export function puedeAbrirCajaPrincipal(user: AuthUser | null) {
  return esAdministrador(user);
}

/** Entregar efectivo a otra caja: `caja:movimientos` o `caja:cerrar` (guard del backend). */
export function puedeEntregarEfectivo(user: AuthUser | null) {
  return canAccess(user, "caja", "caja:movimientos", "caja:cerrar");
}

/** Cajas abiertas de la empresa (destinos de una entrega), la principal primero. */
export function useCajasAbiertasQuery(enabled = true) {
  const empresaId = useAuthStore((s) => s.empresaId);
  const sessionEnabled = useSessionQueryEnabled();
  return useQuery({
    queryKey: [...CAJA_QUERY_KEY, empresaId, "abiertas"],
    queryFn: fetchCajasAbiertas,
    enabled: sessionEnabled && enabled,
    staleTime: 0,
  });
}

/**
 * Entrega de efectivo de la caja `sesionId` a otra caja abierta. Propone la caja
 * principal y todo el efectivo esperado; los rechazos conocidos del backend
 * (`CAJA_EFECTIVO_INSUFICIENTE`, `CAJA_SESION_NO_ABIERTA`…) quedan en `serverError`.
 */
export function useEntregaForm(
  sesionId: string,
  esperado: number,
  destinos: CajaAbierta[],
) {
  // "" sigue al destino propuesto hasta que el cajero elige otro.
  const [elegido, setElegido] = useState("");
  const [monto, setMontoState] = useState(() =>
    formatMontoInput(Math.max(0, esperado)),
  );
  const [observaciones, setObservaciones] = useState("");
  const [serverError, setServerError] = useState<string | null>(null);

  const destinoId = destinos.some((d) => d.id === elegido)
    ? elegido
    : destinoPredeterminado(destinos);
  const destino = destinos.find((d) => d.id === destinoId) ?? null;
  const evaluacion = evaluarEntrega({
    destinoId,
    montoTexto: monto,
    esperado,
    observaciones,
  });

  /** Devuelve la caja que entregó, o `null` si el backend rechazó la entrega. */
  const submit = async (): Promise<CajaSesionConResumen | null> => {
    if (!evaluacion.payload)
      throw new Error(evaluacion.error ?? "Completa la entrega.");
    setServerError(null);
    try {
      return await entregarCaja(sesionId, evaluacion.payload);
    } catch (e) {
      const mensaje = mensajeErrorEntrega(e);
      if (!mensaje) throw e;
      setServerError(mensaje);
      return null;
    }
  };

  return {
    destinoId,
    destino,
    setDestinoId: (id: string) => {
      setElegido(id);
      setServerError(null);
    },
    monto,
    setMonto: (v: string) => {
      setMontoState(v);
      setServerError(null);
    },
    observaciones,
    setObservaciones,
    evaluacion,
    serverError,
    submit,
  };
}
export type EntregaForm = ReturnType<typeof useEntregaForm>;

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
export function useMovimientoCajaForm(sesionId?: string) {
  const [tipo, setTipoState] = useState<TipoMovimientoManual>("INGRESO");
  const [categoria, setCategoria] = useState("");
  const [amount, setAmount] = useState("");
  const [motivo, setMotivo] = useState("");
  const [otroMedio, setOtroMedioState] = useState(false);
  const [metodoId, setMetodoId] = useState("");
  const [serverError, setServerError] = useState<string | null>(null);
  /** Confirmación del último registro ("Gasto registrado"…); se limpia al editar. */
  const [registrado, setRegistrado] = useState<string | null>(null);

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
    setRegistrado(null);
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
    setRegistrado(null);
    try {
      const res = await crearMovimientoCaja({
        ...evaluacion.payload,
        ...(sesionId ? { sesionId } : {}),
      });
      setAmount("");
      setMotivo("");
      setCategoria("");
      setRegistrado(avisoMovimientoRegistrado(res));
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
      setRegistrado(null);
    },
    amount,
    setAmount: (v: string) => {
      setAmount(v);
      setServerError(null);
      setRegistrado(null);
    },
    motivo,
    setMotivo,
    otroMedio,
    setOtroMedio,
    metodoId,
    setMetodoId,
    evaluacion,
    serverError,
    registrado,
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
  // `null`: sigue al esperado (que baja si se entrega efectivo antes de cerrar).
  const [contadoEditado, setContadoEditado] = useState<string | null>(null);
  const contado = contadoEditado ?? formatMontoInput(esperado);
  const [observaciones, setObservaciones] = useState("");
  const [serverError, setServerError] = useState<string | null>(null);

  const evaluacion = evaluarCierre({
    esperado,
    contadoTexto: contado,
    usarDenominaciones: false,
    conteo: {},
    observaciones,
  });

  /**
   * Devuelve la caja cerrada (o con el cierre por confirmar), o `null` si el backend rechazó
   * el arqueo. `entregarACajaGeneral`: lo contado pasa a la caja general.
   */
  const submit = async (
    opciones: { entregarACajaGeneral?: boolean } = {},
  ): Promise<CajaSesionConResumen | null> => {
    if (!evaluacion.payload)
      throw new Error(evaluacion.error ?? "Arqueo inválido");
    setServerError(null);
    try {
      return await cerrarCaja(sesionId, {
        ...evaluacion.payload,
        ...(opciones.entregarACajaGeneral ? { entregarACajaGeneral: true } : {}),
      });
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
    setContado: (v: string) => setContadoEditado(v),
    /** Vuelve a proponer el esperado (p. ej. al cambiar la entrega previa al cierre). */
    resetContado: () => setContadoEditado(null),
    observaciones,
    setObservaciones,
    evaluacion,
    serverError,
    submit,
  };
}
export type CerrarCajaForm = ReturnType<typeof useCerrarCajaForm>;

/** Caja general: donde reposa el efectivo del negocio. Solo la ve el administrador. */
export function useCajaGeneralQuery() {
  const empresaId = useAuthStore((s) => s.empresaId);
  const user = useAuthStore((s) => s.user);
  const enabled = useSessionQueryEnabled();
  return useQuery({
    queryKey: [...CAJA_QUERY_KEY, empresaId, "general"],
    queryFn: fetchCajaGeneral,
    enabled: enabled && esAdministrador(user) && cajaHabilitada(user),
    staleTime: 0,
  });
}

/** Cierres de empleados que esperan la confirmación del administrador. */
export function useCierresPorConfirmarQuery() {
  const empresaId = useAuthStore((s) => s.empresaId);
  const user = useAuthStore((s) => s.user);
  const enabled = useSessionQueryEnabled();
  return useQuery({
    queryKey: [...CAJA_QUERY_KEY, empresaId, "por-confirmar"],
    queryFn: () => fetchCajaSesiones({ estado: "POR_CONFIRMAR" }, 1),
    enabled:
      enabled && esAdministrador(user) && canAccess(user, "caja", "caja:aprobar"),
    staleTime: 0,
  });
}
