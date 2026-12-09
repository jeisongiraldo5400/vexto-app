import { apiFetch, fetchEmpresas } from "@/core/http/api";
import { loadSession } from "@/core/session/secure-session";

/** POR_CONFIRMAR: el empleado cerró y el administrador debe confirmar o rechazar el cierre. */
export type EstadoCaja = "ABIERTA" | "POR_CONFIRMAR" | "CERRADA" | "REVISADA";
export type TipoMovimientoCaja = "INGRESO" | "RETIRO" | "REEMBOLSO";
export type TipoMovimientoManual = "INGRESO" | "RETIRO";

export type Denominacion = { valor: number; cantidad: number };

export type CajaSesion = {
  id: string;
  usuarioId: string;
  usuarioNombre: string | null;
  /** Caja principal del administrador: recibe el efectivo que entregan las demás. */
  esPrincipal: boolean;
  sucursalId: string | null;
  sucursalNombre: string | null;
  almacenId: string | null;
  almacenNombre: string | null;
  baseInicial: number;
  estado: EstadoCaja;
  abiertaAt: string;
  cerradaAt: string | null;
  /** Distinto de `usuarioId` en un cierre forzado. */
  cerradaPor: string | null;
  cerradaPorNombre: string | null;
  /** `null` mientras la caja está abierta. */
  efectivoEsperado: number | null;
  efectivoContado: number | null;
  /** contado − esperado: positivo sobrante, negativo faltante. */
  diferencia: number | null;
  denominaciones: Denominacion[] | null;
  observacionesApertura: string | null;
  observacionesCierre: string | null;
  revisadaPor: string | null;
  revisadaPorNombre: string | null;
  revisadaAt: string | null;
  observacionesRevision: string | null;
  /** Contado que registró el cajero, si un supervisor ajustó el cierre. */
  efectivoContadoOriginal: number | null;
  ajustadaPor: string | null;
  ajustadaPorNombre: string | null;
  ajustadaAt: string | null;
  motivoAjuste: string | null;
  /** Al confirmar el cierre, el efectivo contado pasa a la caja general. */
  entregarAlConfirmar?: boolean;
  /** Motivo del último cierre rechazado por el administrador (la caja volvió a abrirse). */
  motivoRechazo?: string | null;
  rechazadaPorNombre?: string | null;
  rechazadaAt?: string | null;
};

export type CajaMovimiento = {
  id: string;
  cajaSesionId: string;
  tipo: TipoMovimientoCaja;
  metodoPagoId: string;
  metodoPagoNombre: string | null;
  esEfectivo: boolean;
  monto: number;
  motivo: string;
  /** Categoría del ingreso o retiro manual; si se omitió el detalle, `motivo` la repite. */
  categoria: string | null;
  referenciaTipo: string | null;
  referenciaId: string | null;
  usuarioId: string;
  anuladoAt: string | null;
  anuladoPor: string | null;
  createdAt: string;
};

export type CajaTotalesMetodo = {
  metodoPagoId: string | null;
  metodoPagoNombre: string;
  esEfectivo: boolean;
  cobros: number;
  cantidadCobros: number;
  ingresos: number;
  retiros: number;
  reembolsos: number;
  egresos: number;
  neto: number;
};

/** Cómo se registra un retiro en Finanzas: gasto, compra o `null` (retiro simple). */
export type RegistraComo = "GASTO" | "COMPRA";

export type CajaEgreso = {
  id: string;
  tipo: RegistraComo;
  concepto: string;
  metodoPagoId: string | null;
  metodoPagoNombre: string | null;
  esEfectivo: boolean;
  monto: number;
  createdAt: string;
};

export type CajaResumen = {
  sesionId: string;
  /** `true`: calculado ahora; `false`: snapshot guardado al cierre. */
  enVivo: boolean;
  generadoAt: string;
  baseInicial: number;
  efectivo: {
    cobros: number;
    ingresos: number;
    retiros: number;
    reembolsos: number;
    gastos: number;
    compras: number;
    esperado: number;
  };
  porMetodo: CajaTotalesMetodo[];
  cobrosPorOrigen: {
    ventas: number;
    creditos: number;
    reparaciones: number;
    separados: number;
  };
  totales: {
    cobros: number;
    ingresos: number;
    retiros: number;
    reembolsos: number;
    gastos: number;
    compras: number;
  };
  conteos: {
    ventas: number;
    pagos: number;
    abonosSeparado: number;
    anulaciones: number;
    devoluciones: number;
    movimientos: number;
  };
  movimientos: CajaMovimiento[];
  egresos: CajaEgreso[];
};

export type CajaSesionConResumen = { sesion: CajaSesion; resumen: CajaResumen };
export type CajaActual = {
  sesion: CajaSesion | null;
  resumen: CajaResumen | null;
  /** Cierre del usuario que espera la confirmación del administrador (sin caja abierta). */
  cierrePendiente?: CajaSesionConResumen | null;
};

export const CAJA_PAGE_SIZE = 20;

export const ESTADO_CAJA_LABEL: Record<string, string> = {
  ABIERTA: "Abierta",
  POR_CONFIRMAR: "Por confirmar",
  CERRADA: "Cerrada",
  REVISADA: "Revisada",
};

export const ESTADO_CAJA_FILTROS = [
  { value: "", label: "Todas" },
  { value: "ABIERTA", label: "Abiertas" },
  { value: "POR_CONFIRMAR", label: "Por confirmar" },
  { value: "CERRADA", label: "Cerradas" },
  { value: "REVISADA", label: "Revisadas" },
];

export const DIFERENCIA_FILTROS = [
  { value: "", label: "Cualquier cierre" },
  { value: "true", label: "Con diferencia" },
  { value: "false", label: "Cuadradas" },
];

export const TIPO_MOVIMIENTO_LABEL: Record<string, string> = {
  INGRESO: "Ingreso",
  RETIRO: "Retiro",
  REEMBOLSO: "Reembolso",
};

const num = (v: unknown) => Number(v ?? 0) || 0;
const numOrNull = (v: unknown) => (v == null ? null : num(v));

function mapNums<T extends object>(raw: T | undefined | null): T {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw ?? {})) out[k] = num(v);
  return out as T;
}

/** Los montos pueden llegar como string decimal (`"1500.00"`). */
export function toCajaSesion(raw: CajaSesion): CajaSesion {
  return {
    ...raw,
    esPrincipal: raw.esPrincipal === true,
    baseInicial: num(raw.baseInicial),
    efectivoEsperado: numOrNull(raw.efectivoEsperado),
    efectivoContado: numOrNull(raw.efectivoContado),
    diferencia: numOrNull(raw.diferencia),
    efectivoContadoOriginal: numOrNull(raw.efectivoContadoOriginal),
    ajustadaPor: raw.ajustadaPor ?? null,
    ajustadaPorNombre: raw.ajustadaPorNombre ?? null,
    ajustadaAt: raw.ajustadaAt ?? null,
    motivoAjuste: raw.motivoAjuste ?? null,
    entregarAlConfirmar: raw.entregarAlConfirmar === true,
    motivoRechazo: raw.motivoRechazo ?? null,
    rechazadaPorNombre: raw.rechazadaPorNombre ?? null,
    rechazadaAt: raw.rechazadaAt ?? null,
    denominaciones: raw.denominaciones
      ? raw.denominaciones.map((d) => ({
          valor: num(d.valor),
          cantidad: num(d.cantidad),
        }))
      : null,
  };
}

export function toCajaMovimiento(raw: CajaMovimiento): CajaMovimiento {
  return {
    ...raw,
    monto: num(raw.monto),
    esEfectivo: raw.esEfectivo === true,
    categoria: raw.categoria ?? null,
  };
}

/** Referencia de los movimientos de una entrega de efectivo entre cajas. */
export const REFERENCIA_TRASPASO = "TRASPASO";

/** Entrega entre cajas: RETIRO en la que entrega, INGRESO en la que recibe. */
export function esTraspaso(m: Pick<CajaMovimiento, "referenciaTipo">) {
  return m.referenciaTipo === REFERENCIA_TRASPASO;
}

/** Título de un movimiento: su tipo o, si es un traspaso, el sentido de la entrega. */
export function tituloMovimiento(
  m: Pick<CajaMovimiento, "tipo" | "referenciaTipo">,
) {
  if (esTraspaso(m))
    return m.tipo === "INGRESO" ? "Recibido de otra caja" : "Entrega a otra caja";
  return TIPO_MOVIMIENTO_LABEL[m.tipo] ?? m.tipo;
}

/** "Categoría: detalle", o solo el motivo si no hay categoría o el detalle la repite. */
export function textoMovimiento(m: Pick<CajaMovimiento, "categoria" | "motivo">) {
  return m.categoria && m.categoria !== m.motivo
    ? `${m.categoria}: ${m.motivo}`
    : m.motivo;
}

export function toCajaResumen(raw: CajaResumen): CajaResumen {
  return {
    ...raw,
    baseInicial: num(raw.baseInicial),
    efectivo: mapNums(raw.efectivo),
    cobrosPorOrigen: mapNums(raw.cobrosPorOrigen),
    totales: mapNums(raw.totales),
    conteos: mapNums(raw.conteos),
    porMetodo: (raw.porMetodo ?? []).map((m) => ({
      ...m,
      metodoPagoNombre: m.metodoPagoNombre || "Sin método",
      esEfectivo: m.esEfectivo === true,
      cobros: num(m.cobros),
      cantidadCobros: num(m.cantidadCobros),
      ingresos: num(m.ingresos),
      retiros: num(m.retiros),
      reembolsos: num(m.reembolsos),
      egresos: num(m.egresos),
      neto: num(m.neto),
    })),
    movimientos: (raw.movimientos ?? []).map(toCajaMovimiento),
    egresos: (raw.egresos ?? []).map((e) => ({ ...e, monto: num(e.monto) })),
  };
}

function toConResumen(raw: CajaSesionConResumen): CajaSesionConResumen {
  return {
    sesion: toCajaSesion(raw.sesion),
    resumen: toCajaResumen(raw.resumen),
  };
}

/** Caja abierta del usuario con su arqueo en vivo; `sesion: null` si no tiene. */
export async function fetchCajaActual(): Promise<CajaActual> {
  const raw = await apiFetch<CajaActual>("caja/sesion-actual");
  const cierrePendiente =
    raw?.cierrePendiente?.sesion && raw.cierrePendiente.resumen
      ? toConResumen(raw.cierrePendiente)
      : null;
  if (!raw?.sesion || !raw.resumen) return { sesion: null, resumen: null, cierrePendiente };
  return { ...toConResumen({ sesion: raw.sesion, resumen: raw.resumen }), cierrePendiente };
}

export type AbrirCajaPayload = {
  /** Sin valor: $0, o en la caja general el efectivo contado en su último cierre. */
  baseInicial?: number;
  almacenId?: string;
  observaciones?: string;
  /** Solo administradores; una sola principal abierta por empresa. */
  esPrincipal?: boolean;
};

export async function abrirCaja(body: AbrirCajaPayload) {
  return toConResumen(
    await apiFetch<CajaSesionConResumen>("caja/abrir", { method: "POST", body }),
  );
}

/** Sin `metodoPagoId` el backend usa el método en efectivo de la empresa. */
export type CrearMovimientoCajaPayload = {
  tipo: TipoMovimientoManual;
  monto: number;
  categoria?: string;
  motivo?: string;
  metodoPagoId?: string;
  /** Caja general (solo administradores); si se omite, va a la caja propia. */
  sesionId?: string;
};

/** Categoría fija que siempre se ofrece al final y obliga a escribir el motivo. */
export const CATEGORIA_OTRO = "Otro";

export type CajaCategoria = {
  id: string;
  tipo: TipoMovimientoManual;
  nombre: string;
  activo: boolean;
  orden: number;
  /** Solo retiros: el retiro se guarda como gasto o compra de Finanzas ligado a la caja. */
  registraComo: RegistraComo | null;
};

const toRegistraComo = (v: unknown): RegistraComo | null =>
  v === "GASTO" || v === "COMPRA" ? v : null;

/** Categorías activas de ingresos o retiros configuradas por la empresa. */
export async function fetchCajaCategorias(
  tipo: TipoMovimientoManual,
): Promise<CajaCategoria[]> {
  const data = await apiFetch<CajaCategoria[]>(`caja/categorias?tipo=${tipo}`);
  return (Array.isArray(data) ? data : [])
    .filter((c) => c.activo !== false)
    .map((c) => ({
      ...c,
      registraComo: tipo === "RETIRO" ? toRegistraComo(c.registraComo) : null,
    }));
}

export async function crearMovimientoCaja(body: CrearMovimientoCajaPayload) {
  return toCajaMovimiento(
    await apiFetch<CajaMovimiento>("caja/movimientos", { method: "POST", body }),
  );
}

export async function anularMovimientoCaja(id: string) {
  return toCajaMovimiento(
    await apiFetch<CajaMovimiento>(`caja/movimientos/${id}`, {
      method: "DELETE",
    }),
  );
}

/** Elimina un gasto o compra registrado desde la caja abierta propia (204). */
export async function anularEgresoCaja(tipo: RegistraComo, id: string) {
  await apiFetch<void>(`caja/egresos/${tipo === "COMPRA" ? "compra" : "gasto"}/${id}`, {
    method: "DELETE",
  });
}

/** Caja abierta de la empresa a la que se puede entregar efectivo. */
export type CajaAbierta = {
  id: string;
  usuarioId: string;
  usuarioNombre: string | null;
  esPrincipal: boolean;
  sucursalNombre: string | null;
  almacenNombre: string | null;
  abiertaAt: string;
};

/** Cajas abiertas de la empresa (destinos de una entrega), la principal primero. */
export async function fetchCajasAbiertas(): Promise<CajaAbierta[]> {
  const data = await apiFetch<CajaAbierta[]>("caja/sesiones/abiertas");
  return (Array.isArray(data) ? data : []).map((c) => ({
    ...c,
    usuarioNombre: c.usuarioNombre ?? null,
    esPrincipal: c.esPrincipal === true,
    sucursalNombre: c.sucursalNombre ?? null,
    almacenNombre: c.almacenNombre ?? null,
  }));
}

export type EntregarCajaPayload = {
  destinoSesionId: string;
  monto: number;
  observaciones?: string;
};

/** Entrega efectivo de la caja `id` a otra caja abierta; devuelve la caja que entrega. */
export async function entregarCaja(id: string, body: EntregarCajaPayload) {
  return toConResumen(
    await apiFetch<CajaSesionConResumen>(`caja/sesiones/${id}/entregar`, {
      method: "POST",
      body,
    }),
  );
}

/** Arqueo de una sesión: en vivo si está abierta, snapshot si ya cerró. */
export async function fetchCajaResumen(id: string) {
  return toConResumen(
    await apiFetch<CajaSesionConResumen>(`caja/sesiones/${id}/resumen`),
  );
}

export type CerrarCajaPayload = {
  efectivoContado: number;
  /** Pasar lo contado a la caja general (al cerrar o al confirmarse el cierre). */
  entregarACajaGeneral?: boolean;
  denominaciones?: Denominacion[];
  observaciones?: string;
};

export async function cerrarCaja(id: string, body: CerrarCajaPayload) {
  return toConResumen(
    await apiFetch<CajaSesionConResumen>(`caja/sesiones/${id}/cerrar`, {
      method: "POST",
      body,
    }),
  );
}

/** Confirma el cierre de un empleado: el efectivo pasa a la caja general. */
export async function confirmarCierreCaja(id: string) {
  return toConResumen(
    await apiFetch<CajaSesionConResumen>(`caja/sesiones/${id}/confirmar-cierre`, {
      method: "POST",
      body: {},
    }),
  );
}

/** Rechaza el cierre: la caja vuelve a abrirse y el empleado ve el motivo. */
export async function rechazarCierreCaja(id: string, motivo: string) {
  return toConResumen(
    await apiFetch<CajaSesionConResumen>(`caja/sesiones/${id}/rechazar-cierre`, {
      method: "POST",
      body: { motivo: motivo.trim() },
    }),
  );
}

/** Una caja abierta vista desde la caja general. */
export type CajaGeneralCaja = {
  id: string;
  usuarioNombre: string;
  esPrincipal: boolean;
  efectivoEsperado: number;
  totalCobrado: number;
  abiertaAt: string;
};

/** Caja general: donde reposa el efectivo del negocio (nunca se cierra). */
export type CajaGeneral = {
  principal: CajaSesionConResumen | null;
  saldoAnterior: number;
  cajas: CajaGeneralCaja[];
  efectivoTotal: number;
};

export async function fetchCajaGeneral(): Promise<CajaGeneral> {
  const raw = await apiFetch<CajaGeneral>("caja/general");
  return {
    principal: raw?.principal ? toConResumen(raw.principal) : null,
    saldoAnterior: num(raw?.saldoAnterior),
    cajas: (raw?.cajas ?? []).map((c) => ({
      ...c,
      usuarioNombre: c.usuarioNombre || "Cajero",
      esPrincipal: c.esPrincipal === true,
      efectivoEsperado: num(c.efectivoEsperado),
      totalCobrado: num(c.totalCobrado),
    })),
    efectivoTotal: num(raw?.efectivoTotal),
  };
}

export async function revisarCaja(id: string, observaciones = "") {
  const texto = observaciones.trim();
  return toConResumen(
    await apiFetch<CajaSesionConResumen>(`caja/sesiones/${id}/revisar`, {
      method: "POST",
      body: texto ? { observaciones: texto } : {},
    }),
  );
}

export type AjustarCierrePayload = { efectivoContado: number; motivo: string };

/** Corrección del efectivo contado de una caja CERRADA o REVISADA (`caja:aprobar`). */
export async function ajustarCierreCaja(id: string, body: AjustarCierrePayload) {
  return toConResumen(
    await apiFetch<CajaSesionConResumen>(`caja/sesiones/${id}/ajustar`, {
      method: "POST",
      body,
    }),
  );
}

export type CajaAlertas = { umbral: number; sesiones: CajaSesion[] };

/** Cajas cerradas sin revisar cuya |diferencia| supera el umbral de la empresa. */
export async function fetchCajaAlertas(): Promise<CajaAlertas> {
  const data = await apiFetch<CajaAlertas>("caja/alertas");
  return {
    umbral: num(data?.umbral),
    sesiones: (data?.sesiones ?? []).map(toCajaSesion),
  };
}

export type CajaSesionesFiltros = {
  estado?: string;
  /** `YYYY-MM-DD` sobre la fecha de apertura. */
  desde?: string;
  hasta?: string;
  /** `"true"`: con sobrante/faltante; `"false"`: cuadradas; vacío: todas. */
  conDiferencia?: string;
};

export async function fetchCajaSesiones(
  filtros: CajaSesionesFiltros = {},
  pagina = 1,
) {
  const q = new URLSearchParams({
    pagina: String(pagina),
    limite: String(CAJA_PAGE_SIZE),
  });
  for (const key of ["estado", "desde", "hasta", "conDiferencia"] as const) {
    const value = filtros[key];
    if (value) q.set(key, value);
  }
  const data = await apiFetch<{ sesiones: CajaSesion[]; total: number }>(
    `caja/sesiones?${q.toString()}`,
  );
  return {
    sesiones: (data?.sesiones ?? []).map(toCajaSesion),
    total: data?.total ?? 0,
  };
}

/** Nombre y NIT de la empresa activa para el comprobante; `null` si no se pudo leer. */
export async function fetchEmpresaActual(): Promise<{
  nombre: string;
  nit: string | null;
} | null> {
  try {
    const session = await loadSession();
    if (!session?.accessToken) return null;
    const empresas = await fetchEmpresas(session.accessToken);
    const empresa = empresas.find((e) => e.id === session.empresaId);
    return empresa ? { nombre: empresa.nombre, nit: empresa.nit } : null;
  } catch {
    return null;
  }
}

/** Fecha y hora local `dd/mm/aaaa hh:mm` de un ISO; `—` si falta o es inválida. */
export function formatFechaHora(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
