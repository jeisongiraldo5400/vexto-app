import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Alert } from 'react-native';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/core/http/api-error';
import { router, useLocalSearchParams } from '@/test-utils/expo-router';
import { makeUser, signInAs, withQuery } from '@/test-utils/fixtures';
import { render, waitFor } from '@/test-utils/renderer';

import {
  errorAnulacion,
  esAdministrador,
  devolucionVentaLabel,
  estadoVentaLabel,
  fetchVentaDetalle,
  fetchVentaPorNumero,
  fetchVentas,
  getAnulacionVenta,
  puedeAnularVentas,
  rangoFechas,
  sugerirReembolsos,
  validarReembolsos,
} from './adapters';
import { buildFacturaHtml } from './factura';
import { VentaDetailScreen } from './venta-detail-screen';
import { VentasListScreen } from './ventas-list-screen';

const { apiFetch, postIdempotent } = vi.hoisted(() => ({ apiFetch: vi.fn(), postIdempotent: vi.fn() }));
vi.mock('@/core/http/api', () => ({ apiFetch }));
vi.mock('@/core/http/idempotent', async (orig) => ({
  ...(await orig<typeof import('@/core/http/idempotent')>()),
  postIdempotent,
}));

const hoy = new Date().toISOString();
const haceTresDias = new Date(Date.now() - 3 * 86_400_000).toISOString();

const ventaRaw = {
  id: 'v1',
  numeroFactura: 'FV-100',
  clienteId: 'c1',
  clienteNombre: 'Ana Pérez',
  usuarioId: 'u1',
  usuarioNombre: 'Carlos Vendedor',
  almacenId: 'a1',
  almacenNombre: 'Principal',
  fecha: hoy,
  items: [
    {
      productoId: 'p1',
      productoNombre: 'Cargador',
      productoCodigo: 'C1',
      cantidad: 2,
      precioUnitario: '25000.00',
      subtotal: '50000.00',
      impuesto: 0,
      total: '50000.00',
    },
  ],
  subtotal: '50000.00',
  impuesto: '0',
  total: '50000.00',
  estado: 'pagada',
  metodoPagoId: 'm1',
  metodoPagoNombre: 'Efectivo',
  metodosPagoNombres: ['Efectivo', 'Nequi'],
  esCredito: false,
};

const detalleRaw = {
  ...ventaRaw,
  pagos: [
    { id: 'pg1', monto: '30000.00', metodoPagoId: 'm1', metodoPagoNombre: 'Efectivo', estado: 'completado', fechaPago: hoy },
    { id: 'pg2', monto: '20000.00', metodoPagoId: 'm2', metodoPagoNombre: 'Nequi', estado: 'completado', fechaPago: hoy },
  ],
  totalPagado: 50000,
  saldoPendiente: 0,
  saldoReembolsable: 50000,
};

const metodos = [
  { id: 'm1', nombre: 'Efectivo', codigo: 'efectivo', estado: 'activo' },
  { id: 'm2', nombre: 'Nequi', codigo: 'nequi', estado: 'activo' },
  { id: 'm3', nombre: 'Crédito', codigo: 'credito', estado: 'activo' },
];

const ADMIN = { rol: { id: 'r1', codigo: 'ADMIN', nombre: 'Administrador' } };
const permisosAdmin = ['ventas:ver', 'ventas:eliminar', 'caja:ver'];

let detalle: Record<string, unknown> = detalleRaw;

const lastAlert = () => vi.mocked(Alert.alert).mock.calls.at(-1)!;

beforeEach(() => {
  vi.clearAllMocks();
  detalle = detalleRaw;
  useLocalSearchParams.mockReturnValue({ id: 'v1' });
  signInAs(makeUser(permisosAdmin, ['ventas', 'caja'], ADMIN));
  apiFetch.mockImplementation(async (path: string) => {
    if (path.startsWith('ventas?')) return { ventas: [ventaRaw], total: 1 };
    if (path === 'ventas/detalles/v1') return detalle;
    if (path === 'ventas/numero/FV-100') return ventaRaw;
    if (path.startsWith('ventas/numero/')) throw new ApiError(404, 'No encontrada');
    if (path === '/metodos-pago') return metodos;
    return {};
  });
  postIdempotent.mockResolvedValue(undefined);
});

describe('adapters del historial de ventas', () => {
  it('lista con rango de fechas, estado y paginación; normaliza montos', async () => {
    const { fechaDesde, fechaHasta } = rangoFechas('hoy');
    const page = await fetchVentas({ rango: 'hoy', estado: 'pagada', pagina: 2 });
    expect(apiFetch).toHaveBeenCalledWith(
      `ventas?pagina=2&limite=20&fechaDesde=${fechaDesde}&fechaHasta=${fechaHasta}&estado=pagada`,
    );
    expect(page.total).toBe(1);
    expect(page.ventas[0]).toMatchObject({ total: 50000, estado: 'pagada' });
    expect(page.ventas[0].items[0]).toMatchObject({ precioUnitario: 25000, subtotal: 50000 });
  });

  it('rangos de fechas', () => {
    const base = new Date(2026, 10, 27, 10);
    expect(rangoFechas('hoy', base)).toEqual({ fechaDesde: '2026-11-27', fechaHasta: '2026-11-27' });
    expect(rangoFechas('ayer', base)).toEqual({ fechaDesde: '2026-11-26', fechaHasta: '2026-11-26' });
    expect(rangoFechas('7d', base)).toEqual({ fechaDesde: '2026-11-21', fechaHasta: '2026-11-27' });
  });

  it('búsqueda por número: 404 → null', async () => {
    expect((await fetchVentaPorNumero(' FV-100 '))?.id).toBe('v1');
    expect(await fetchVentaPorNumero('NO-EXISTE')).toBeNull();
  });

  it('detalle: pagos y saldo reembolsable numéricos', async () => {
    const d = await fetchVentaDetalle('v1');
    expect(d.pagos.map((p) => p.monto)).toEqual([30000, 20000]);
    expect(d.saldoReembolsable).toBe(50000);
  });

  it('estado visible y crédito', () => {
    expect(estadoVentaLabel({ estado: 'cancelada', esCredito: true })).toBe('Anulada');
    expect(estadoVentaLabel({ estado: 'pendiente', esCredito: true })).toBe('Crédito');
    expect(estadoVentaLabel({ estado: 'pagada' })).toBe('Pagada');
    // Devoluciones: un segundo estado; una anulada no lo lleva.
    expect(devolucionVentaLabel({ estado: 'pagada', devolucion: 'total' })).toBe('Devuelta');
    expect(devolucionVentaLabel({ estado: 'pagada', devolucion: 'parcial' })).toBe('Devolución parcial');
    expect(devolucionVentaLabel({ estado: 'pagada', devolucion: 'ninguna' })).toBeNull();
    expect(devolucionVentaLabel({ estado: 'cancelada', devolucion: 'total' })).toBeNull();
  });

  it('administrador por código de rol y permiso de anular', () => {
    expect(esAdministrador(makeUser([], [], { rol: { id: 'r', codigo: 'administrador', nombre: 'A' } }))).toBe(true);
    expect(esAdministrador(makeUser([], [], { rol: { id: 'r', codigo: 'vendedor', nombre: 'V' } }))).toBe(false);
    expect(puedeAnularVentas(makeUser(['ventas:ver'], [], ADMIN))).toBe(false);
    expect(puedeAnularVentas(makeUser(['pos:eliminar'], [], ADMIN))).toBe(true);
  });

  it('sin límite de fecha: pagada o pendiente se anulan siempre; anulada no aplica', () => {
    expect(getAnulacionVenta({ estado: 'pagada', fecha: hoy }).permitida).toBe(true);
    expect(getAnulacionVenta({ estado: 'pagada', fecha: haceTresDias })).toEqual({ visible: true, permitida: true });
    expect(getAnulacionVenta({ estado: 'pendiente', fecha: haceTresDias }).permitida).toBe(true);
    expect(getAnulacionVenta({ estado: 'cancelada', fecha: hoy }).visible).toBe(false);
  });

  it('reembolso sugerido por método, sin crédito interno y recortado al máximo', () => {
    const pagos = [
      { metodoPagoId: 'm1', metodoPagoNombre: 'Efectivo', monto: 10000, estado: 'completado' },
      { metodoPagoId: 'm1', metodoPagoNombre: 'Efectivo', monto: 5000, estado: 'completado' },
      { metodoPagoId: 'm2', metodoPagoNombre: 'Nequi', monto: 20000, estado: 'completado' },
      { metodoPagoId: 'm3', metodoPagoNombre: 'Crédito', monto: 9000, estado: 'completado' },
      { metodoPagoId: 'm2', metodoPagoNombre: 'Nequi', monto: 7000, estado: 'cancelado' },
    ];
    expect(sugerirReembolsos(pagos, 100000, metodos)).toEqual([
      { metodoPagoId: 'm1', metodoPagoNombre: 'Efectivo', monto: 15000 },
      { metodoPagoId: 'm2', metodoPagoNombre: 'Nequi', monto: 20000 },
    ]);
    expect(sugerirReembolsos(pagos, 25000, metodos).map((l) => l.monto)).toEqual([15000, 10000]);
  });

  it('validación del reembolso', () => {
    expect(validarReembolsos([{ monto: 50000 }], 50000, true)).toBeNull();
    expect(validarReembolsos([{ monto: 40000 }], 50000, true)).toMatch(/devolver todo lo cobrado: \$50\.000/);
    expect(validarReembolsos([{ monto: 60000 }], 50000, false)).toMatch(/no puede superar/);
    expect(validarReembolsos([{ monto: 0 }], 50000, false)).toMatch(/Indica el monto/);
  });

  it('traduce errores de negocio y deja pasar CAJA_NO_ABIERTA', () => {
    const plazo = errorAnulacion(new ApiError(409, 'x', { code: 'VENTA_ANULACION_FUERA_DE_PLAZO' })) as Error;
    expect(plazo.message).toMatch(/registra una devolución/);
    const incompleto = errorAnulacion(
      new ApiError(400, 'x', { code: 'VENTA_REEMBOLSO_INCOMPLETO', details: { requerido: 50000 } }),
    ) as Error;
    expect(incompleto.message).toMatch(/\$50\.000/);
    const caja = new ApiError(409, 'Caja', { code: 'CAJA_NO_ABIERTA' });
    expect(errorAnulacion(caja)).toBe(caja);
    expect((errorAnulacion(new ApiError(403, 'Forbidden')) as Error).message).toMatch(/Solo el administrador/);
  });

  it('factura HTML con ítems, pagos y escape', async () => {
    const d = await fetchVentaDetalle('v1');
    const html = buildFacturaHtml({
      empresa: { nombre: 'Tienda <X>', nit: '900' },
      venta: { ...d, estado: 'cancelada' },
    });
    expect(html).toContain('Tienda &lt;X&gt;');
    expect(html).toContain('FV-100');
    expect(html).toContain('Cargador');
    expect(html).toContain('$30.000');
    expect(html).toContain('VENTA ANULADA');
  });
});

describe('lista de ventas', () => {
  it('muestra filas (factura, estado, cliente, total, métodos) y navega al detalle', async () => {
    const view = render(withQuery(<VentasListScreen />));
    await waitFor(() => view.getByText('FV-100'));
    view.getByText('Pagada');
    view.getByText('Ana Pérez');
    view.getByText('$50.000');
    view.getByText(/· Efectivo, Nequi$/);
    expect(apiFetch.mock.calls[0][0]).toMatch(/^ventas\?pagina=1&limite=20&fechaDesde=/);
    view.press(view.getByProps({ accessibilityLabel: 'Venta FV-100' }));
    expect(router.push).toHaveBeenLastCalledWith('/(app)/ventas/v1');
  });

  it('filtro de estado vuelve a consultar', async () => {
    const view = render(withQuery(<VentasListScreen />));
    await waitFor(() => view.getByText('FV-100'));
    view.press('Anuladas');
    await waitFor(() =>
      expect(apiFetch.mock.calls.some(([p]) => String(p).includes('estado=cancelada'))).toBe(true),
    );
  });

  it('busca por número de factura', async () => {
    const view = render(withQuery(<VentasListScreen />));
    view.changeText({ placeholder: 'Número de factura' }, 'NO-1');
    view.press('Buscar factura');
    await waitFor(() => view.getByText('No se encontró la factura NO-1.'));
    view.changeText({ placeholder: 'Número de factura' }, 'FV-100');
    view.press('Buscar factura');
    await waitFor(() => view.getByText('FV-100'));
  });

  it('sin permiso no consulta', () => {
    signInAs(makeUser([], ['ventas']));
    const view = render(withQuery(<VentasListScreen />));
    view.getByText('No tienes permiso para ver el historial de ventas.');
    expect(apiFetch).not.toHaveBeenCalled();
  });
});

describe('detalle de venta', () => {
  it('ítems, totales, pagos, cliente y vendedor', async () => {
    const view = render(withQuery(<VentaDetailScreen />));
    await waitFor(() => view.getByText('Factura FV-100'));
    view.getByText('Pagada');
    view.getByText('Ana Pérez');
    view.getByText('Carlos Vendedor');
    view.getByText('Cargador');
    view.getByText('2 × $25.000');
    view.getByText('Total');
    view.getByText('$20.000');
    view.getByText('Completado');
  });

  it('comparte la factura en PDF', async () => {
    const view = render(withQuery(<VentaDetailScreen />));
    await waitFor(() => view.getByText('Compartir factura'));
    view.press('Compartir factura');
    await waitFor(() => expect(Sharing.shareAsync).toHaveBeenCalledTimes(1));
    expect(vi.mocked(Print.printToFileAsync).mock.calls[0][0]!.html).toContain('FV-100');
  });

  it('un vendedor (no admin) no ve la anulación', async () => {
    signInAs(makeUser(['ventas:ver', 'ventas:eliminar'], ['ventas'], { rol: { id: 'r', codigo: 'vendedor', nombre: 'V' } }));
    const view = render(withQuery(<VentaDetailScreen />));
    await waitFor(() => view.getByText('Factura FV-100'));
    expect(view.queryByText('Anular venta')).toBeNull();
  });
});

describe('anulación de venta', () => {
  const anularBtn = (view: ReturnType<typeof render>) => view.queryAllByText('Anular venta').at(-1)!;

  it('feliz: motivo, reembolso propuesto por método, confirmación y POST', async () => {
    const view = render(withQuery(<VentaDetailScreen />));
    await waitFor(() => view.getByText('Total a reembolsar: $50.000'));
    view.getByProps({ placeholder: 'Reembolso Efectivo', value: '30.000' });
    view.getByProps({ placeholder: 'Reembolso Nequi', value: '20.000' });
    view.changeText({ placeholder: 'Motivo de la anulación' }, ' Cliente desistió ');
    view.press(anularBtn(view));
    expect(lastAlert()[1]).toMatch(/¿Anular la venta FV-100\?.*\$50\.000/);
    lastAlert()[2]![1].onPress!();
    await waitFor(() => expect(postIdempotent).toHaveBeenCalledTimes(1));
    const [path, body] = postIdempotent.mock.calls[0];
    expect(path).toBe('ventas/v1/anular');
    expect(body).toEqual({
      motivo: 'Cliente desistió',
      reembolsos: [
        { metodoPagoId: 'm1', monto: 30000 },
        { metodoPagoId: 'm2', monto: 20000 },
      ],
    });
    await waitFor(() => expect(lastAlert()[0]).toBe('Venta anulada'));
  });

  it('motivo corto: muestra el error y no deja anular', async () => {
    const view = render(withQuery(<VentaDetailScreen />));
    await waitFor(() => view.getByText('Total a reembolsar: $50.000'));
    view.changeText({ placeholder: 'Motivo de la anulación' }, 'abc');
    view.getByText('El motivo debe tener al menos 5 caracteres.');
    expect(view.isDisabled(anularBtn(view))).toBe(true);
    expect(postIdempotent).not.toHaveBeenCalled();
  });

  it('reembolso incompleto en venta pagada bloquea el envío', async () => {
    const view = render(withQuery(<VentaDetailScreen />));
    await waitFor(() => view.getByText('Total a reembolsar: $50.000'));
    view.changeText({ placeholder: 'Motivo de la anulación' }, 'Error de digitación');
    view.changeText({ placeholder: 'Reembolso Nequi' }, '10.000');
    view.getByText(/debes devolver todo lo cobrado: \$50\.000/);
    expect(view.isDisabled(anularBtn(view))).toBe(true);
  });

  it('error de plazo del backend: mensaje de devolución', async () => {
    postIdempotent.mockRejectedValueOnce(
      new ApiError(409, 'Solo se puede anular...', { code: 'VENTA_ANULACION_FUERA_DE_PLAZO' }),
    );
    const view = render(withQuery(<VentaDetailScreen />));
    await waitFor(() => view.getByText('Total a reembolsar: $50.000'));
    view.changeText({ placeholder: 'Motivo de la anulación' }, 'Cliente desistió');
    view.press(anularBtn(view));
    lastAlert()[2]![1].onPress!();
    await waitFor(() => expect(lastAlert()[0]).toBe('No se pudo completar'));
    expect(lastAlert()[1]).toMatch(/registra una devolución/);
  });

  it('venta pagada de otro día: también ofrece anular', async () => {
    detalle = { ...detalleRaw, fecha: haceTresDias };
    const view = render(withQuery(<VentaDetailScreen />));
    await waitFor(() => expect(view.queryAll((n) => n.props.placeholder === 'Motivo de la anulación').length).toBeGreaterThan(0));
    expect(view.queryAllByText(/registra una devolución/)).toHaveLength(0);
  });

  it('caja cerrada: aviso de abrir caja', async () => {
    postIdempotent.mockRejectedValueOnce(new ApiError(409, 'Sin caja', { code: 'CAJA_NO_ABIERTA' }));
    const view = render(withQuery(<VentaDetailScreen />));
    await waitFor(() => view.getByText('Total a reembolsar: $50.000'));
    view.changeText({ placeholder: 'Motivo de la anulación' }, 'Cliente desistió');
    view.press(anularBtn(view));
    lastAlert()[2]![1].onPress!();
    await waitFor(() => expect(lastAlert()[0]).toBe('Caja cerrada'));
  });

  it('sin módulo caja: solo motivo, sin reembolsos', async () => {
    signInAs(makeUser(['ventas:ver', 'ventas:eliminar'], ['ventas'], ADMIN));
    const view = render(withQuery(<VentaDetailScreen />));
    await waitFor(() => view.getByText('Factura FV-100'));
    expect(view.queryByText(/Total a reembolsar/)).toBeNull();
    view.changeText({ placeholder: 'Motivo de la anulación' }, 'Cliente desistió');
    view.press(anularBtn(view));
    lastAlert()[2]![1].onPress!();
    await waitFor(() => expect(postIdempotent).toHaveBeenCalledTimes(1));
    expect(postIdempotent.mock.calls[0][1]).toEqual({ motivo: 'Cliente desistió' });
  });

  it('venta pendiente con abono: reembolso opcional', async () => {
    detalle = {
      ...detalleRaw,
      estado: 'parcial',
      pagos: [detalleRaw.pagos[0]],
      totalPagado: 30000,
      saldoPendiente: 20000,
      saldoReembolsable: 30000,
    };
    const view = render(withQuery(<VentaDetailScreen />));
    await waitFor(() => view.getByText('Reembolsar al cliente'));
    expect(view.queryByText(/Total a reembolsar/)).toBeNull();
    view.press('Reembolsar al cliente');
    view.getByText('Total a reembolsar: $30.000');
  });
});
