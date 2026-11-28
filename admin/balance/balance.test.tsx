import { beforeEach, describe, expect, it, vi } from 'vitest';

import BalanceRoute from '@/app/(app)/balance';
import { ApiError } from '@/core/http/api-error';
import { makeUser, signInAs, withQuery } from '@/test-utils/fixtures';
import { render, textOf, waitFor } from '@/test-utils/renderer';

import {
  balanceUrl,
  diaCorto,
  fetchBalanceGeneral,
  formatMoney,
  formatPct,
  hayMovimientos,
  horaLabel,
  proporcion,
  rangoPeriodo,
  type BalanceGeneral,
} from './adapters';
import { BalanceScreen } from './balance-screen';
import { avisoSinCosto } from './components/resultados-section';

const { apiFetch } = vi.hoisted(() => ({ apiFetch: vi.fn() }));
vi.mock('@/core/http/api', () => ({ apiFetch }));

const balanceRaw: BalanceGeneral = {
  periodo: { desde: '2026-11-01', hasta: '2026-11-28' },
  generadoAt: '2026-11-28T15:00:00.000Z',
  ventas: {
    cantidad: 20,
    total: 1_000_000,
    impuesto: 0,
    ticketPromedio: 50_000,
    anuladas: 1,
    totalAnuladas: 30_000,
    devoluciones: 50_000,
    cantidadDevoluciones: 2,
    productosVendidosSinCosto: 3,
  },
  resultados: {
    ventasBrutas: 1_000_000,
    devoluciones: 50_000,
    ventasNetas: 950_000,
    costoVentas: 600_000,
    utilidadBruta: 350_000,
    margenBruto: 36.8,
    gastos: 120_000,
    utilidadNeta: 230_000,
    margenNeto: 24.2,
  },
  gastosPorCategoria: [
    { categoria: 'Arriendo', cantidad: 1, total: 100_000 },
    { categoria: 'Servicios', cantidad: 2, total: 20_000 },
  ],
  compras: { cantidad: 1, total: 200_000 },
  flujo: {
    entradas: 900_000,
    salidas: 320_000,
    neto: 580_000,
    porMetodo: [
      { metodoPagoId: 'm1', metodoNombre: 'Efectivo', esEfectivo: true, entradas: 600_000, salidas: 320_000, neto: 280_000 },
      { metodoPagoId: 'm2', metodoNombre: 'Nequi', esEfectivo: false, entradas: 300_000, salidas: 0, neto: 300_000 },
    ],
    porConcepto: [
      { concepto: 'Cobros de ventas', sentido: 'entrada', monto: 850_000 },
      { concepto: 'Abonos a créditos', sentido: 'entrada', monto: 50_000 },
      { concepto: 'Compras', sentido: 'salida', monto: 200_000 },
      { concepto: 'Gastos', sentido: 'salida', monto: 120_000 },
    ],
  },
  cajas: {
    abiertas: [
      { sesionId: 's1', usuarioNombre: 'Carlos Cajero', abiertaAt: '2026-11-28T13:00:00.000Z', efectivoEsperado: 180_000 },
    ],
    efectivoCajasAbiertas: 180_000,
    cierresPeriodo: 4,
    contadoCierres: 400_000,
    faltantes: 5_000,
    sobrantes: 0,
  },
  cartera: {
    creditosActivos: 3,
    clientesConDeuda: 2,
    saldoCreditos: 150_000,
    saldoVencido: 40_000,
    separadosActivos: 1,
    saldoSeparados: 70_000,
  },
  inventario: {
    valorCosto: 2_000_000,
    valorVenta: 3_100_000,
    gananciaPotencial: 1_100_000,
    unidades: 1234,
    productosConStock: 40,
    productosAgotados: 5,
    productosSinCosto: 2,
  },
  balance: {
    activos: [
      { concepto: 'Efectivo en cajas abiertas', monto: 180_000 },
      { concepto: 'Cartera de créditos (por cobrar)', monto: 150_000 },
      { concepto: 'Saldos de separados (por cobrar)', monto: 70_000 },
      { concepto: 'Inventario al costo', monto: 2_000_000 },
    ],
    totalActivos: 2_400_000,
    pasivos: [{ concepto: 'Cuentas por pagar a proveedores', monto: 0 }],
    totalPasivos: 0,
    patrimonio: 2_400_000,
  },
  estadisticas: {
    topProductos: [
      { productoId: 'p1', nombre: 'Cargador USB-C', unidades: 12, total: 360_000, utilidad: 120_000 },
      { productoId: 'p2', nombre: 'Audífonos', unidades: 1, total: 90_000, utilidad: 30_000 },
    ],
    porVendedor: [{ usuarioId: 'u1', nombre: 'Ana Pérez', cantidad: 20, total: 1_000_000 }],
    porDia: [
      { fecha: '2026-11-27', cantidad: 5, total: 250_000 },
      { fecha: '2026-11-28', cantidad: 15, total: 750_000 },
    ],
    porHora: [
      { hora: 9, cantidad: 8, total: 400_000 },
      { hora: 15, cantidad: 12, total: 600_000 },
    ],
    porMetodo: [{ metodoNombre: 'Efectivo', total: 600_000 }],
  },
};

const vacio: BalanceGeneral = {
  ...balanceRaw,
  ventas: { ...balanceRaw.ventas, cantidad: 0, total: 0, ticketPromedio: 0, devoluciones: 0, productosVendidosSinCosto: 0 },
  resultados: {
    ventasBrutas: 0,
    devoluciones: 0,
    ventasNetas: 0,
    costoVentas: 0,
    utilidadBruta: 0,
    margenBruto: 0,
    gastos: 0,
    utilidadNeta: 0,
    margenNeto: 0,
  },
  gastosPorCategoria: [],
  flujo: { entradas: 0, salidas: 0, neto: 0, porMetodo: [], porConcepto: [] },
  estadisticas: { topProductos: [], porVendedor: [], porDia: [], porHora: [], porMetodo: [] },
};

let respuesta: BalanceGeneral = balanceRaw;

beforeEach(() => {
  vi.clearAllMocks();
  respuesta = balanceRaw;
  signInAs(makeUser(['reportes:ver'], ['reportes'], { rol: { id: 'r', codigo: 'admin', nombre: 'Administrador' } }));
  apiFetch.mockImplementation(async (path: string) => {
    if (path.startsWith('reportes/balance-general?')) return respuesta;
    return {};
  });
});

const countText = (view: ReturnType<typeof render>, text: string) =>
  view.queryAll((n) => n.type === 'Text' && textOf(n) === text).length;

describe('adapters del balance general', () => {
  it('periodos en días de negocio de Bogotá (semana desde el lunes)', () => {
    // Sábado 28/11/2026, 10:00 en Bogotá.
    const sabado = new Date('2026-11-28T15:00:00Z');
    expect(rangoPeriodo('hoy', sabado)).toEqual({ fechaDesde: '2026-11-28', fechaHasta: '2026-11-28' });
    expect(rangoPeriodo('semana', sabado)).toEqual({ fechaDesde: '2026-11-23', fechaHasta: '2026-11-28' });
    expect(rangoPeriodo('mes', sabado)).toEqual({ fechaDesde: '2026-11-01', fechaHasta: '2026-11-28' });
    expect(rangoPeriodo('mesAnterior', sabado)).toEqual({ fechaDesde: '2026-10-01', fechaHasta: '2026-10-31' });
  });

  it('usa la hora de Bogotá aunque en UTC ya sea otro día', () => {
    // 1/12 03:00 UTC = lunes 30/11 22:00 en Bogotá.
    const noche = new Date('2026-12-01T03:00:00Z');
    expect(rangoPeriodo('hoy', noche)).toEqual({ fechaDesde: '2026-11-30', fechaHasta: '2026-11-30' });
    expect(rangoPeriodo('semana', noche)).toEqual({ fechaDesde: '2026-11-30', fechaHasta: '2026-11-30' });
    expect(rangoPeriodo('mes', noche).fechaDesde).toBe('2026-11-01');
    // Domingo: la semana sigue empezando el lunes anterior.
    expect(rangoPeriodo('semana', new Date('2026-11-29T12:00:00Z')).fechaDesde).toBe('2026-11-23');
    // Enero → mes anterior es diciembre del año pasado.
    expect(rangoPeriodo('mesAnterior', new Date('2027-01-15T12:00:00Z'))).toEqual({
      fechaDesde: '2026-12-01',
      fechaHasta: '2026-12-31',
    });
  });

  it('URL y llamada a la API', async () => {
    const rango = { fechaDesde: '2026-11-01', fechaHasta: '2026-11-28' };
    expect(balanceUrl(rango)).toBe('reportes/balance-general?fechaDesde=2026-11-01&fechaHasta=2026-11-28');
    const b = await fetchBalanceGeneral(rango);
    expect(apiFetch).toHaveBeenCalledWith('reportes/balance-general?fechaDesde=2026-11-01&fechaHasta=2026-11-28');
    expect(b.resultados.utilidadNeta).toBe(230_000);
  });

  it('formatos', () => {
    expect(formatMoney(1_234_567)).toBe('$1.234.567');
    expect(formatMoney(-5_000)).toBe('-$5.000');
    expect(formatPct(24.25)).toBe('24,3 %');
    expect(formatPct(0)).toBe('0 %');
    expect(diaCorto('2026-11-28')).toBe('28/11');
    expect(horaLabel(0)).toBe('12 a. m.');
    expect(horaLabel(9)).toBe('9 a. m.');
    expect(horaLabel(12)).toBe('12 p. m.');
    expect(horaLabel(15)).toBe('3 p. m.');
    expect(proporcion(50, 200)).toBe(25);
    expect(proporcion(0, 200)).toBe(0);
    expect(proporcion(1, 10_000)).toBe(2);
    expect(proporcion(10, 0)).toBe(0);
    expect(avisoSinCosto(1)).toBe('1 producto vendido no tiene costo registrado; la utilidad aparece mayor de lo real.');
    expect(hayMovimientos(balanceRaw)).toBe(true);
    expect(hayMovimientos(vacio)).toBe(false);
  });
});

describe('BalanceScreen', () => {
  it('la ruta reexporta la pantalla', () => {
    expect(BalanceRoute).toBe(BalanceScreen);
  });

  it('pide el mes actual y muestra utilidad, secciones, aviso y balance', async () => {
    const view = render(withQuery(<BalanceScreen />));
    await waitFor(() => view.getByText('Estado de resultados'));
    const mes = rangoPeriodo('mes');
    expect(apiFetch).toHaveBeenCalledWith(balanceUrl(mes));

    // Hero: utilidad neta con margen, ventas netas y flujo neto.
    view.getByText('Utilidad neta');
    expect(countText(view, '$230.000')).toBeGreaterThanOrEqual(2);
    view.getByText('Margen 24,2 %');
    view.getByText('Ventas netas: $950.000');
    view.getByText('Flujo neto: $580.000');

    // KPIs.
    view.getByText('Cartera por cobrar');
    view.getByText('$220.000');
    view.getByText('Ticket promedio');
    view.getByText('$50.000');

    for (const t of [
      '¿Con cuánta plata cuento?',
      'Flujo de caja',
      'Cartera',
      'Inventario',
      'Balance simplificado',
      'Estadísticas',
    ])
      view.getByText(t);

    // Estado de resultados.
    view.getByText('= Utilidad bruta (36,8 %)');
    view.getByText('Arriendo (1)');
    view.getByText('3 productos vendidos no tienen costo registrado; la utilidad aparece mayor de lo real.');

    // Dinero y cajas.
    view.getByText('Nequi');
    view.getByText('Carlos Cajero');
    view.getByText('Faltantes $5.000');
    view.getByText('Las compras salen de caja pero no son gasto: se vuelven inventario.');

    // Balance simplificado.
    view.getByText('Total activos');
    expect(countText(view, '$2.400.000')).toBe(2);
    view.getByText('Aún no se registran deudas con proveedores.');
    view.getByText('Balance de gestión, no contable oficial.');

    // Estadísticas.
    view.getByText('1. Cargador USB-C');
    view.getByText('12 unidades');
    view.getByText('Utilidad $120.000');
    view.getByText('28/11');
    view.getByText('3 p. m.');
  });

  it('cambia de periodo con los chips', async () => {
    const view = render(withQuery(<BalanceScreen />));
    await waitFor(() => view.getByText('Estado de resultados'));
    view.press('Hoy');
    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith(balanceUrl(rangoPeriodo('hoy'))));
    view.press('Mes anterior');
    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith(balanceUrl(rangoPeriodo('mesAnterior'))));
  });

  it('sin costo registrado ni movimientos: estado vacío y sin aviso', async () => {
    respuesta = vacio;
    const view = render(withQuery(<BalanceScreen />));
    await waitFor(() => view.getByText('Sin movimientos en este periodo'));
    expect(view.queryByText(/la utilidad aparece mayor de lo real/)).toBeNull();
    expect(view.queryByText('Estadísticas')).toBeNull();
    // Cartera e inventario siguen visibles (son al día de hoy).
    view.getByText('Cartera');
    view.getByText('Inventario');
  });

  it('error de la API: mensaje y reintento', async () => {
    apiFetch.mockRejectedValue(new ApiError(500, 'No se pudo generar el balance'));
    const view = render(withQuery(<BalanceScreen />));
    await waitFor(() => view.getByText('No se pudo generar el balance'));
    view.getByText('Reintentar');
  });

  it('sin permiso no consulta', () => {
    signInAs(makeUser(['ventas:ver'], ['ventas']));
    const view = render(withQuery(<BalanceScreen />));
    view.getByText('Solo un administrador puede ver el balance general.');
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it("un usuario con reportes:ver que no es administrador no lo ve", () => {
    signInAs(makeUser(["reportes:ver"], ["reportes"]));
    const view = render(withQuery(<BalanceScreen />));
    view.getByText("Solo un administrador puede ver el balance general.");
  });
});
