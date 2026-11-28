import { formatCurrency } from "@/core/format";
import { apiFetch } from "@/core/http/api";

// ---------------------------------------------------------------------------
// Tipos: `BalanceGeneral` de `GET /reportes/balance-general` (vexto-backend,
// reportes/application/services/balance-general.service.ts).
// ---------------------------------------------------------------------------

export type EstadoResultados = {
  ventasBrutas: number;
  devoluciones: number;
  ventasNetas: number;
  costoVentas: number;
  utilidadBruta: number;
  /** Porcentaje (0 si no hay ventas). */
  margenBruto: number;
  gastos: number;
  utilidadNeta: number;
  margenNeto: number;
};

export type FlujoMetodo = {
  metodoPagoId: string | null;
  metodoNombre: string;
  esEfectivo: boolean;
  entradas: number;
  salidas: number;
  neto: number;
};

export type FlujoConcepto = {
  concepto: string;
  sentido: "entrada" | "salida";
  monto: number;
};

export type FlujoCaja = {
  entradas: number;
  salidas: number;
  neto: number;
  porMetodo: FlujoMetodo[];
  porConcepto: FlujoConcepto[];
};

export type BalanceSimplificado = {
  activos: { concepto: string; monto: number }[];
  totalActivos: number;
  pasivos: { concepto: string; monto: number }[];
  totalPasivos: number;
  patrimonio: number;
};

export type BalanceGeneral = {
  periodo: { desde: string; hasta: string };
  generadoAt: string;
  ventas: {
    cantidad: number;
    total: number;
    impuesto: number;
    ticketPromedio: number;
    anuladas: number;
    totalAnuladas: number;
    devoluciones: number;
    cantidadDevoluciones: number;
    /** Productos vendidos sin costo registrado: su utilidad aparece inflada. */
    productosVendidosSinCosto: number;
  };
  resultados: EstadoResultados;
  gastosPorCategoria: { categoria: string; cantidad: number; total: number }[];
  compras: { cantidad: number; total: number };
  flujo: FlujoCaja;
  cajas: {
    abiertas: {
      sesionId: string;
      usuarioNombre: string;
      abiertaAt: string;
      efectivoEsperado: number;
    }[];
    efectivoCajasAbiertas: number;
    cierresPeriodo: number;
    contadoCierres: number;
    faltantes: number;
    sobrantes: number;
  };
  cartera: {
    creditosActivos: number;
    clientesConDeuda: number;
    saldoCreditos: number;
    saldoVencido: number;
    separadosActivos: number;
    saldoSeparados: number;
  };
  inventario: {
    valorCosto: number;
    valorVenta: number;
    gananciaPotencial: number;
    unidades: number;
    productosConStock: number;
    productosAgotados: number;
    productosSinCosto: number;
  };
  balance: BalanceSimplificado;
  estadisticas: {
    topProductos: {
      productoId: string;
      nombre: string;
      unidades: number;
      total: number;
      utilidad: number;
    }[];
    porVendedor: { usuarioId: string; nombre: string; cantidad: number; total: number }[];
    porDia: { fecha: string; cantidad: number; total: number }[];
    porHora: { hora: number; cantidad: number; total: number }[];
    porMetodo: { metodoNombre: string; total: number }[];
  };
};

// ---------------------------------------------------------------------------
// Periodos (días de negocio en America/Bogota: UTC−5 todo el año, sin horario de verano)
// ---------------------------------------------------------------------------

export type PeriodoBalance = "hoy" | "semana" | "mes" | "mesAnterior";

export const PERIODO_OPCIONES: { value: PeriodoBalance; label: string }[] = [
  { value: "hoy", label: "Hoy" },
  { value: "semana", label: "Semana" },
  { value: "mes", label: "Mes" },
  { value: "mesAnterior", label: "Mes anterior" },
];

export type RangoBalance = { fechaDesde: string; fechaHasta: string };

const BOGOTA_OFFSET_MS = 5 * 60 * 60 * 1000;

const ymd = (d: Date) =>
  `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;

/** Día de negocio (Bogotá) de un instante, como fecha UTC a medianoche. */
function diaBogota(now: Date): Date {
  const b = new Date(now.getTime() - BOGOTA_OFFSET_MS);
  return new Date(Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate()));
}

/**
 * Rango `YYYY-MM-DD` de cada periodo. La semana empieza el lunes; "Mes anterior" va del
 * primer al último día del mes pasado.
 */
export function rangoPeriodo(periodo: PeriodoBalance, now: Date = new Date()): RangoBalance {
  const hoy = diaBogota(now);
  const y = hoy.getUTCFullYear();
  const m = hoy.getUTCMonth();
  switch (periodo) {
    case "hoy":
      return { fechaDesde: ymd(hoy), fechaHasta: ymd(hoy) };
    case "semana": {
      const desdeLunes = (hoy.getUTCDay() + 6) % 7;
      const lunes = new Date(hoy.getTime() - desdeLunes * 86_400_000);
      return { fechaDesde: ymd(lunes), fechaHasta: ymd(hoy) };
    }
    case "mesAnterior":
      return {
        fechaDesde: ymd(new Date(Date.UTC(y, m - 1, 1))),
        fechaHasta: ymd(new Date(Date.UTC(y, m, 0))),
      };
    default:
      return { fechaDesde: ymd(new Date(Date.UTC(y, m, 1))), fechaHasta: ymd(hoy) };
  }
}

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------

export function balanceUrl({ fechaDesde, fechaHasta }: RangoBalance): string {
  return `reportes/balance-general?${new URLSearchParams({ fechaDesde, fechaHasta }).toString()}`;
}

export function fetchBalanceGeneral(rango: RangoBalance): Promise<BalanceGeneral> {
  return apiFetch<BalanceGeneral>(balanceUrl(rango));
}

// ---------------------------------------------------------------------------
// Formato
// ---------------------------------------------------------------------------

/** Moneda con signo (`-$1.234`, nunca `$-1.234`). */
export function formatMoney(n: number): string {
  return n < 0 ? `-${formatCurrency(Math.abs(n))}` : formatCurrency(n);
}

/** `32.5` → `"32,5 %"`. */
export function formatPct(n: number): string {
  return `${(Math.round(n * 10) / 10).toString().replace(".", ",")} %`;
}

/** `"2026-11-24"` → `"24/11"`. */
export function diaCorto(fecha: string): string {
  const [, m, d] = fecha.slice(0, 10).split("-");
  return d && m ? `${d}/${m}` : fecha;
}

/** `14` → `"2 p. m."`. */
export function horaLabel(hora: number): string {
  const h = ((hora % 12) + 12) % 12 || 12;
  return `${h} ${hora < 12 ? "a. m." : "p. m."}`;
}

/** Porcentaje (0–100) de `value` frente al máximo, para las barras. */
export function proporcion(value: number, max: number): number {
  if (max <= 0 || value <= 0) return 0;
  return Math.min(100, Math.max(2, Math.round((value / max) * 100)));
}

export function plural(n: number, uno: string, varios: string): string {
  return `${n} ${n === 1 ? uno : varios}`;
}

/** ¿Hubo algún movimiento en el periodo? (cartera e inventario no dependen del periodo). */
export function hayMovimientos(b: BalanceGeneral): boolean {
  return (
    b.ventas.cantidad > 0 ||
    b.flujo.entradas > 0 ||
    b.flujo.salidas > 0 ||
    b.resultados.gastos > 0 ||
    b.ventas.devoluciones > 0
  );
}
