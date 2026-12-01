import { Alert } from 'react-native';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/core/http/api-error';
import { router, useLocalSearchParams } from '@/test-utils/expo-router';
import { makeUser, signInAs, withQuery } from '@/test-utils/fixtures';
import { render, waitFor } from '@/test-utils/renderer';

import { useInventarioStore } from '../store';
import {
  agregarProducto,
  anularEntrada,
  construirPayload,
  crearEntrada,
  fetchEntradas,
  fetchProveedores,
  filtrarProveedores,
  nuevaLinea,
  precargarCosto,
  toEntrada,
  totalesEntrada,
  validarEntrada,
  type FormEntrada,
} from './adapters';
import { EntradaDetailScreen } from './entrada-detail-screen';
import { EntradaNuevaScreen } from './entrada-nueva-screen';
import { EntradasListScreen } from './entradas-list-screen';

const { apiFetch } = vi.hoisted(() => ({ apiFetch: vi.fn() }));
vi.mock('@/core/http/api', async () => ({ ...(await import('@/core/http/api-error')), apiFetch }));
vi.mock('@/hooks/use-debounced-value', () => ({ useDebouncedValue: <T,>(v: T) => v }));
const scanner = vi.hoisted(() => ({ onCode: null as null | ((code: string) => unknown) }));
vi.mock('@/admin/sales/components/barcode-scanner-modal', () => ({
  BarcodeScannerModal: (p: { visible: boolean; feedback: string | null; onCode: (code: string) => unknown }) => {
    if (p.visible) scanner.onCode = p.onCode;
    return p.feedback;
  },
}));

const BASE = ['inventario:ver', 'inventario:crear', 'productos:ver', 'proveedores:ver'];
const TODOS = [...BASE, 'inventario:eliminar', 'costos:ver', 'compras:crear', 'metodos_pago:ver'];
const MODULOS = ['inventario', 'finanzas'];
const confirmLast = () => {
  const call = vi.mocked(Alert.alert).mock.calls.at(-1)!;
  call[2]!.at(-1)!.onPress!();
  return call;
};

const entradaRaw = {
  id: 'e1',
  numero: 'ENT-2026-00001',
  estado: 'REGISTRADA',
  fechaDocumento: '2026-11-28',
  createdAt: '2026-11-28T15:00:00.000Z',
  proveedorId: 'pr1',
  proveedorNombre: 'Distribuidora Andina',
  almacenId: 'a1',
  almacenNombre: 'Principal',
  numeroFactura: 'FV-889',
  observaciones: 'Llegó completo',
  total: 45000,
  cantidadProductos: 2,
  unidades: 3,
  actualizoCostos: true,
  compraId: 'c1',
  usuarioId: 'u1',
  usuarioNombre: 'Ana Pérez',
  anuladaAt: null,
  anuladaPorNombre: null,
  motivoAnulacion: null,
  items: [
    {
      id: 'i1',
      productoId: 'p1',
      productoNombre: 'Cargador',
      productoCodigo: 'C1',
      codigoBarras: '770',
      cantidad: 2,
      costoUnitario: 15000,
      subtotal: 30000,
      costoAnterior: 14000,
    },
    {
      id: 'i2',
      productoId: 'p3',
      productoNombre: 'Cargador rápido',
      productoCodigo: 'C3',
      codigoBarras: null,
      cantidad: 1,
      costoUnitario: 15000,
      subtotal: 15000,
      costoAnterior: 15000,
    },
  ],
};
const sinCostos = {
  ...entradaRaw,
  total: null,
  items: entradaRaw.items.map((i) => ({ ...i, costoUnitario: null, subtotal: null, costoAnterior: null })),
};

type Init = { method?: string; body?: unknown } | undefined;

beforeEach(() => {
  vi.clearAllMocks();
  useInventarioStore.setState({ almacenPorEmpresa: {}, cargadas: {} });
  signInAs(makeUser(TODOS, MODULOS));
  useLocalSearchParams.mockReturnValue({});
  apiFetch.mockImplementation(async (path: string, init?: Init) => {
    if (path === '/almacenes')
      return [
        { id: 'a1', codigo: '01', nombre: 'Principal', activo: true },
        { id: 'a2', codigo: '02', nombre: 'Bodega', activo: true },
      ];
    if (path.startsWith('/productos/buscar'))
      return [
        { id: 'p1', nombre: 'Cargador', codigo: 'C1', codigoBarras: '770', precioVenta: 1, puntaje: 1 },
        { id: 'p3', nombre: 'Cargador rápido', codigo: 'C3', codigoBarras: null, precioVenta: 1, puntaje: 0.8 },
      ];
    if (path === '/productos/codigo-barras/770')
      return { id: 'p1', nombre: 'Cargador', codigo: 'C1', codigoBarras: '770', precioVenta: 30000 };
    if (path === '/productos/p1') return { id: 'p1', nombre: 'Cargador', precioCompra: 1500 };
    if (path === '/productos/p3') return { id: 'p3', nombre: 'Cargador rápido', precioCompra: 2000 };
    if (path === '/proveedores?activo=true')
      return [
        { id: 'pr2', nombre: 'Zeta Importaciones', nit: '900', telefono: null, activo: true },
        { id: 'pr1', nombre: 'Distribuidora Andina', nit: '800123', telefono: '300', activo: true },
        { id: 'pr3', nombre: 'Inactivo SAS', nit: null, telefono: null, activo: false },
      ];
    if (path === '/metodos-pago')
      return [
        { id: 'm1', nombre: 'Efectivo', codigo: 'efectivo', estado: 'activo' },
        { id: 'm2', nombre: 'Crédito', codigo: 'credito', estado: 'activo' },
        { id: 'm3', nombre: 'Separado', codigo: 'separado', estado: 'activo' },
        { id: 'm4', nombre: 'Transferencia', codigo: 'transferencia', estado: 'activo' },
      ];
    if (path === '/entradas-inventario' && init?.method === 'POST') return entradaRaw;
    if (path.startsWith('/entradas-inventario?')) return { entradas: [entradaRaw], total: 1 };
    if (path === '/entradas-inventario/e1') return entradaRaw;
    return {};
  });
});

const form = (patch: Partial<FormEntrada> = {}): FormEntrada => ({
  almacenId: 'a1',
  proveedorId: null,
  numeroFactura: '',
  fechaDocumento: '2026-11-28',
  observaciones: '',
  lineas: [{ ...nuevaLinea({ id: 'p1', nombre: 'Cargador', codigo: 'C1', codigoBarras: null }, 2), costoTxt: '1.500,5' }],
  verCostos: true,
  actualizarCostos: true,
  registrarCompra: false,
  metodoPagoId: null,
  ...patch,
});

describe('adapters de entradas', () => {
  it('listado: filtros en la URL y mapeo (costos nulos sin costos:ver)', async () => {
    const r = await fetchEntradas({ busqueda: ' FV-889 ', estado: 'ANULADA', almacenId: 'a1', proveedorId: null }, 2);
    expect(apiFetch).toHaveBeenCalledWith('/entradas-inventario?pagina=2&limite=20&busqueda=FV-889&estado=ANULADA&almacenId=a1');
    expect(r).toMatchObject({ total: 1 });
    expect(r.entradas[0]).toMatchObject({ numero: 'ENT-2026-00001', total: 45000, unidades: 3, compraId: 'c1' });
    const e = toEntrada(sinCostos);
    expect(e.total).toBeNull();
    expect(e.items[0]).toMatchObject({ cantidad: 2, costoUnitario: null, subtotal: null });
    expect(toEntrada({ id: 'x', estado: 'anulada', total: '12.5' })).toMatchObject({ estado: 'ANULADA', total: 12.5, items: [] });
  });

  it('crear y anular van a sus endpoints', async () => {
    const payload = construirPayload(form());
    await crearEntrada(payload);
    expect(apiFetch).toHaveBeenLastCalledWith('/entradas-inventario', { method: 'POST', body: payload });
    await anularEntrada('e1', '  Factura duplicada ').catch(() => {});
    expect(apiFetch).toHaveBeenLastCalledWith('/entradas-inventario/e1/anular', {
      method: 'POST',
      body: { motivo: 'Factura duplicada' },
    });
  });

  it('proveedores: solo activos, ordenados y filtrables sin tildes', async () => {
    const lista = await fetchProveedores();
    expect(apiFetch).toHaveBeenCalledWith('/proveedores?activo=true');
    expect(lista.map((p) => p.nombre)).toEqual(['Distribuidora Andina', 'Zeta Importaciones']);
    expect(filtrarProveedores(lista, 'ANDINÁ').map((p) => p.id)).toEqual(['pr1']);
    expect(filtrarProveedores(lista, '900').map((p) => p.id)).toEqual(['pr2']);
    expect(filtrarProveedores(lista, '  ')).toHaveLength(2);
  });

  it('agregar un producto repetido suma a su cantidad; el costo se precarga si no se escribió', () => {
    const p = { id: 'p1', nombre: 'Cargador', codigo: 'C1', codigoBarras: null };
    let r = agregarProducto([], p);
    expect(r).toMatchObject({ existente: false, lineas: [{ productoId: 'p1', cantidadTxt: '1' }] });
    r = agregarProducto(r.lineas, p);
    expect(r).toMatchObject({ existente: true, lineas: [{ cantidadTxt: '2' }] });
    expect(r.lineas).toHaveLength(1);
    expect(precargarCosto(r.lineas, 'p1', 1500)[0].costoTxt).toBe('1.500');
    const editada = [{ ...r.lineas[0], costoTxt: '', costoEditado: true }];
    expect(precargarCosto(editada, 'p1', 1500)[0].costoTxt).toBe('');
    expect(totalesEntrada(precargarCosto(r.lineas, 'p1', 1500))).toEqual({ productos: 1, unidades: 2, total: 3000 });
  });

  it('payload: sin vacíos, costos solo con costos:ver y compra con método', () => {
    expect(construirPayload(form({ numeroFactura: ' FV-1 ', proveedorId: 'pr1' }))).toEqual({
      almacenId: 'a1',
      proveedorId: 'pr1',
      numeroFactura: 'FV-1',
      fechaDocumento: '2026-11-28',
      items: [{ productoId: 'p1', cantidad: 2, costoUnitario: 1500.5 }],
      actualizarCostos: true,
    });
    expect(construirPayload(form({ verCostos: false, fechaDocumento: '' }))).toEqual({
      almacenId: 'a1',
      items: [{ productoId: 'p1', cantidad: 2 }],
    });
    expect(construirPayload(form({ registrarCompra: true, metodoPagoId: 'm1', actualizarCostos: false }))).toMatchObject({
      actualizarCostos: false,
      registrarCompra: true,
      metodoPagoId: 'm1',
    });
  });

  it('valida almacén, fecha, productos, cantidades, costos y método de la compra', () => {
    expect(validarEntrada(form())).toBeNull();
    expect(validarEntrada(form({ almacenId: null }))).toBe('Elige el almacén que recibe la mercancía.');
    expect(validarEntrada(form({ fechaDocumento: '2026-02-30' }))).toBe('La fecha debe tener el formato AAAA-MM-DD.');
    expect(validarEntrada(form({ lineas: [] }))).toBe('Agrega al menos un producto.');
    const linea = form().lineas[0];
    expect(validarEntrada(form({ lineas: [{ ...linea, cantidadTxt: '0' }] }))).toBe('La cantidad de Cargador debe ser mayor a 0.');
    expect(validarEntrada(form({ lineas: [{ ...linea, costoTxt: '1,2,3' }] }))).toBe('Revisa el costo de Cargador.');
    expect(validarEntrada(form({ lineas: [{ ...linea, costoTxt: '1,2,3' }], verCostos: false }))).toBeNull();
    expect(validarEntrada(form({ registrarCompra: true }))).toBe('Elige el método con el que se pagó la compra.');
  });
});

const switchDe = (view: ReturnType<typeof render>, label: string) =>
  view.queryAll((n) => n.type === 'Switch' && n.props.accessibilityLabel === label)[0];
const postEntrada = () =>
  apiFetch.mock.calls.find(([p, i]) => p === '/entradas-inventario' && (i as Init)?.method === 'POST');

describe('nueva entrada', () => {
  it('agrega por búsqueda y escaneo, une repetidos, precarga costos y envía el documento', async () => {
    const view = render(withQuery(<EntradaNuevaScreen />));
    await waitFor(() => view.getByText('Almacén que recibe: Principal'));
    expect(view.isDisabled('Registrar entrada')).toBe(true);

    // Proveedor
    view.press('Sin proveedor');
    await waitFor(() => view.getByText('Zeta Importaciones'));
    expect(view.queryByText('Inactivo SAS')).toBeNull();
    view.changeText({ placeholder: 'Buscar proveedor (nombre o NIT)' }, 'andina');
    expect(view.queryByText('Zeta Importaciones')).toBeNull();
    view.press('Distribuidora Andina');
    view.getByText('NIT 800123 · 300');

    // Producto por búsqueda
    view.changeText({ placeholder: 'Agregar producto: nombre, código o barras' }, 'carg');
    await waitFor(() => view.getByText('Cargador rápido'));
    view.press(view.getByProps({ accessibilityLabel: 'Agregar Cargador' }));
    view.getByText('Se agregó Cargador.');
    await waitFor(() => expect(view.getByProps({ accessibilityLabel: 'Costo unitario de Cargador' }).props.value).toBe('1.500'));

    // El mismo producto por escaneo suma 1
    view.press(view.getByProps({ accessibilityLabel: 'Escanear código de barras' }));
    await scanner.onCode!('770');
    await waitFor(() => view.getByText('Cargador: ahora 2 unidad(es).'));
    expect(view.getByProps({ accessibilityLabel: 'Cantidad de Cargador' }).props.value).toBe('2');
    expect(apiFetch.mock.calls.filter(([p]) => p === '/productos/p1')).toHaveLength(1);

    // Segundo producto, con stepper y costo editado
    view.changeText({ placeholder: 'Agregar producto: nombre, código o barras' }, 'rap');
    await waitFor(() => view.getByProps({ accessibilityLabel: 'Agregar Cargador rápido' }));
    view.press(view.getByProps({ accessibilityLabel: 'Agregar Cargador rápido' }));
    view.press(view.getByProps({ accessibilityLabel: 'Sumar 1 a Cargador rápido' }));
    view.press(view.getByProps({ accessibilityLabel: 'Sumar 1 a Cargador rápido' }));
    view.press(view.getByProps({ accessibilityLabel: 'Restar 1 a Cargador rápido' }));
    view.changeText({ accessibilityLabel: 'Costo unitario de Cargador rápido' }, '2.500');
    // La precarga que llegue después no pisa lo escrito.
    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith('/productos/p3'));
    await new Promise((r) => setTimeout(r, 10));
    expect(view.getByProps({ accessibilityLabel: 'Costo unitario de Cargador rápido' }).props.value).toBe('2.500');
    view.getByText('Subtotal $5.000');
    view.getByText('$8.000');

    view.changeText({ placeholder: 'Factura o remisión (opcional)' }, ' FV-889 ');
    view.changeText({ placeholder: 'Fecha del documento (AAAA-MM-DD)' }, '2026-11-28');
    view.changeText({ placeholder: 'Observaciones (opcional)' }, 'Llegó completo');
    view.press('Registrar entrada');
    const [, mensaje] = vi.mocked(Alert.alert).mock.calls.at(-1)!;
    expect(mensaje).toBe(
      'Se registrará la entrada de 2 producto(s) (4 unidad(es)) en Principal de Distribuidora Andina, factura FV-889. Total: $8.000. Se actualizará el costo de los productos.',
    );
    confirmLast();
    await waitFor(() => expect(postEntrada()).toBeTruthy());
    expect(postEntrada()![1]).toEqual({
      method: 'POST',
      body: {
        almacenId: 'a1',
        proveedorId: 'pr1',
        numeroFactura: 'FV-889',
        fechaDocumento: '2026-11-28',
        observaciones: 'Llegó completo',
        items: [
          { productoId: 'p1', cantidad: 2, costoUnitario: 1500 },
          { productoId: 'p3', cantidad: 2, costoUnitario: 2500 },
        ],
        actualizarCostos: true,
      },
    });
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/(app)/inventario/entradas/e1?nueva=1'));
    expect(Alert.alert).toHaveBeenCalledWith('Entrada registrada', 'Se registró la entrada ENT-2026-00001.');
  });

  it('producto y almacén desde el stock, sin actualizar costos, y quitar la línea', async () => {
    useLocalSearchParams.mockReturnValue({ productoId: 'p1', nombre: 'Cargador', codigo: 'C1', almacenId: 'a2' });
    const view = render(withQuery(<EntradaNuevaScreen />));
    await waitFor(() => view.getByText('Almacén que recibe: Bodega'));
    await waitFor(() => expect(view.getByProps({ accessibilityLabel: 'Costo unitario de Cargador' }).props.value).toBe('1.500'));
    view.fire(switchDe(view, 'Actualizar costo de los productos'), 'onValueChange', false);
    view.press('Registrar entrada');
    confirmLast();
    await waitFor(() => expect(postEntrada()).toBeTruthy());
    expect(postEntrada()![1]).toMatchObject({
      body: { almacenId: 'a2', items: [{ productoId: 'p1', cantidad: 1, costoUnitario: 1500 }], actualizarCostos: false },
    });
    view.press(view.getByProps({ accessibilityLabel: 'Quitar Cargador' }));
    expect(view.queryAll((n) => n.props.accessibilityLabel === 'Cantidad de Cargador')).toHaveLength(0);
    expect(view.isDisabled('Registrar entrada')).toBe(true);
  });

  it('sin costos:ver no muestra ni envía costos', async () => {
    signInAs(makeUser(BASE, MODULOS));
    useLocalSearchParams.mockReturnValue({ productoId: 'p1', nombre: 'Cargador', codigo: 'C1' });
    const view = render(withQuery(<EntradaNuevaScreen />));
    await waitFor(() => view.getByText('Almacén que recibe: Principal'));
    expect(view.queryAll((n) => n.props.accessibilityLabel === 'Costo unitario de Cargador')).toHaveLength(0);
    expect(switchDe(view, 'Actualizar costo de los productos')).toBeUndefined();
    expect(switchDe(view, 'Registrar compra en Finanzas')).toBeUndefined();
    expect(view.queryByText('Total')).toBeNull();
    expect(apiFetch).not.toHaveBeenCalledWith('/productos/p1');
    view.press('Registrar entrada');
    expect(vi.mocked(Alert.alert).mock.calls.at(-1)![1]).toBe(
      'Se registrará la entrada de 1 producto(s) (1 unidad(es)) en Principal.',
    );
    confirmLast();
    await waitFor(() => expect(postEntrada()).toBeTruthy());
    expect((postEntrada()![1] as { body: unknown }).body).toEqual({
      almacenId: 'a1',
      fechaDocumento: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      items: [{ productoId: 'p1', cantidad: 1 }],
    });
  });

  it('registrar la compra exige el método (sin crédito ni separado)', async () => {
    useLocalSearchParams.mockReturnValue({ productoId: 'p1', nombre: 'Cargador', codigo: 'C1' });
    const view = render(withQuery(<EntradaNuevaScreen />));
    await waitFor(() => view.getByText('Almacén que recibe: Principal'));
    expect(view.queryByText('Efectivo')).toBeNull();
    view.fire(switchDe(view, 'Registrar compra en Finanzas'), 'onValueChange', true);
    await waitFor(() => view.getByText('Transferencia'));
    view.getByText('Efectivo');
    expect(view.queryByText('Crédito')).toBeNull();
    expect(view.queryByText('Separado')).toBeNull();
    view.getByText('Elige el método con el que se pagó la compra.');
    expect(view.isDisabled('Registrar entrada')).toBe(true);
    view.press('Transferencia');
    await waitFor(() => expect(view.getByProps({ accessibilityLabel: 'Costo unitario de Cargador' }).props.value).toBe('1.500'));
    view.press('Registrar entrada');
    expect(String(vi.mocked(Alert.alert).mock.calls.at(-1)![1])).toContain(
      'La compra quedará en Finanzas pagada con Transferencia.',
    );
    confirmLast();
    await waitFor(() => expect(postEntrada()).toBeTruthy());
    expect(postEntrada()![1]).toMatchObject({ body: { registrarCompra: true, metodoPagoId: 'm4' } });
  });

  it('muestra el error del backend y sin inventario:crear no deja registrar', async () => {
    useLocalSearchParams.mockReturnValue({ productoId: 'p1', nombre: 'Cargador' });
    const base = apiFetch.getMockImplementation()!;
    apiFetch.mockImplementation(async (path: string, init?: Init) => {
      if (path === '/entradas-inventario' && init?.method === 'POST')
        throw new ApiError(404, 'Proveedor no encontrado');
      return base(path, init);
    });
    const view = render(withQuery(<EntradaNuevaScreen />));
    await waitFor(() => view.getByText('Almacén que recibe: Principal'));
    view.press('Registrar entrada');
    confirmLast();
    await waitFor(() => view.getByText('Proveedor no encontrado'));
    expect(router.replace).not.toHaveBeenCalled();
    view.unmount();

    signInAs(makeUser(['inventario:ver'], ['inventario']));
    const sin = render(withQuery(<EntradaNuevaScreen />));
    sin.getByText(/No tienes permiso para registrar entradas/);
  });
});

describe('listado de entradas', () => {
  it('muestra número, proveedor, factura, cantidades, total y estado; filtra y abre el detalle', async () => {
    const view = render(withQuery(<EntradasListScreen />));
    await waitFor(() => view.getByText('ENT-2026-00001'));
    expect(apiFetch).toHaveBeenCalledWith('/entradas-inventario?pagina=1&limite=20');
    view.getByText('Distribuidora Andina · Factura FV-889');
    view.getByText(/· 2 producto\(s\) · 3 u\.$/);
    view.getByText('$45.000');
    view.getByText('Registrada');
    view.press('Anuladas');
    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith('/entradas-inventario?pagina=1&limite=20&estado=ANULADA'));
    view.changeText({ placeholder: 'Número, factura o proveedor' }, 'FV');
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/entradas-inventario?pagina=1&limite=20&busqueda=FV&estado=ANULADA'),
    );
    view.press(view.getByProps({ accessibilityLabel: 'Entrada ENT-2026-00001' }));
    expect(router.push).toHaveBeenLastCalledWith('/(app)/inventario/entradas/e1');
  });

  it('sin costos no muestra el total; vacío y sin permiso', async () => {
    signInAs(makeUser(['inventario:ver'], ['inventario']));
    const base = apiFetch.getMockImplementation()!;
    apiFetch.mockImplementation(async (path: string, init?: Init) =>
      path.startsWith('/entradas-inventario?') ? { entradas: [sinCostos], total: 1 } : base(path, init),
    );
    const view = render(withQuery(<EntradasListScreen />));
    await waitFor(() => view.getByText('ENT-2026-00001'));
    expect(view.queryByText('$45.000')).toBeNull();
    view.unmount();

    apiFetch.mockImplementation(async (path: string, init?: Init) =>
      path.startsWith('/entradas-inventario?') ? { entradas: [], total: 0 } : base(path, init),
    );
    const vacia = render(withQuery(<EntradasListScreen />));
    await waitFor(() => vacia.getByText('Aún no hay entradas registradas.'));
    vacia.unmount();

    signInAs(makeUser(['inventario:crear'], ['inventario']));
    const sin = render(withQuery(<EntradasListScreen />));
    sin.getByText(/No tienes permiso para ver el inventario/);
  });
});

describe('detalle de entrada', () => {
  it('muestra datos, productos con costos y la compra asociada', async () => {
    useLocalSearchParams.mockReturnValue({ id: 'e1', nueva: '1' });
    const view = render(withQuery(<EntradaDetailScreen />));
    await waitFor(() => view.getByText('Entrada ENT-2026-00001 registrada.'));
    expect(apiFetch).toHaveBeenCalledWith('/entradas-inventario/e1');
    view.getByText('Entrada de mercancía');
    view.getByText('FV-889');
    view.getByText('Registrada en Finanzas');
    view.getByText('Ana Pérez');
    view.getByText('Observaciones: Llegó completo');
    view.getByText('Productos (2)');
    view.getByText('$30.000');
    view.getByText('Código C1 · 2 × $15.000 · antes $14.000');
    view.getByText('Código C3 · 1 × $15.000');
    view.getByText('Anular entrada');
  });

  it('anula con motivo y muestra el 409 del backend', async () => {
    useLocalSearchParams.mockReturnValue({ id: 'e1' });
    const base = apiFetch.getMockImplementation()!;
    apiFetch.mockImplementation(async (path: string, init?: Init) => {
      if (path === '/entradas-inventario/e1/anular')
        throw new ApiError(409, 'No se puede anular: ya se vendieron unidades de Cargador');
      return base(path, init);
    });
    const view = render(withQuery(<EntradaDetailScreen />));
    await waitFor(() => view.getByText('ENT-2026-00001'));
    expect(view.isDisabled(view.getByProps({ accessibilityLabel: 'Anular entrada' }))).toBe(true);
    view.changeText({ placeholder: 'Motivo de la anulación' }, 'Dup');
    view.getByText('Escribe al menos 5 caracteres.');
    view.changeText({ placeholder: 'Motivo de la anulación' }, 'Factura duplicada');
    view.press(view.getByProps({ accessibilityLabel: 'Anular entrada' }));
    expect(confirmLast()[0]).toBe('Anular entrada');
    await waitFor(() => view.getByText('No se puede anular: ya se vendieron unidades de Cargador'));
    expect(apiFetch).toHaveBeenCalledWith('/entradas-inventario/e1/anular', {
      method: 'POST',
      body: { motivo: 'Factura duplicada' },
    });
  });

  it('sin costos ni inventario:eliminar: sin montos ni anulación; anulada muestra el motivo', async () => {
    signInAs(makeUser(['inventario:ver'], ['inventario']));
    useLocalSearchParams.mockReturnValue({ id: 'e1' });
    const base = apiFetch.getMockImplementation()!;
    apiFetch.mockImplementation(async (path: string, init?: Init) =>
      path === '/entradas-inventario/e1'
        ? {
            ...sinCostos,
            estado: 'ANULADA',
            anuladaAt: '2026-11-29T10:00:00.000Z',
            anuladaPorNombre: 'Luis',
            motivoAnulacion: 'Factura duplicada',
          }
        : base(path, init),
    );
    const view = render(withQuery(<EntradaDetailScreen />));
    await waitFor(() => view.getByText('Motivo: Factura duplicada'));
    view.getByText('Anulada');
    view.getByText('Luis');
    view.getByText('2 u.');
    expect(view.queryByText(/\$/)).toBeNull();
    expect(view.queryAll((n) => n.props.accessibilityLabel === 'Anular entrada')).toHaveLength(0);
  });
});
