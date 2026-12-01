import * as SecureStore from 'expo-secure-store';
import { Alert } from 'react-native';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/core/http/api-error';
import { router, useLocalSearchParams } from '@/test-utils/expo-router';
import { makeUser, signInAs, withQuery } from '@/test-utils/fixtures';
import { render, waitFor } from '@/test-utils/renderer';

import {
  fetchMovimientos,
  fetchStockDeProductos,
  registrarMovimiento,
  toMovimiento,
  toStockItem,
  validarMovimiento,
  type StockItem,
} from './adapters';
import { InventarioHistorialScreen } from './inventario-historial-screen';
import { InventarioMovimientoScreen } from './inventario-movimiento-screen';
import { InventarioStockScreen } from './inventario-stock-screen';
import { useInventarioStore } from './store';

const { apiFetch } = vi.hoisted(() => ({ apiFetch: vi.fn() }));
vi.mock('@/core/http/api', async () => ({ ...(await import('@/core/http/api-error')), apiFetch }));
vi.mock('@/hooks/use-debounced-value', () => ({ useDebouncedValue: <T,>(v: T) => v }));
// El modal de escaneo se prueba en ventas; aquí se expone su `onCode`.
const scanner = vi.hoisted(() => ({ onCode: null as null | ((code: string) => unknown) }));
vi.mock('@/admin/sales/components/barcode-scanner-modal', () => ({
  BarcodeScannerModal: (p: { visible: boolean; feedback: string | null; onCode: (code: string) => unknown }) => {
    if (p.visible) scanner.onCode = p.onCode;
    return p.feedback;
  },
}));

const TODOS = ['inventario:ver', 'inventario:crear', 'inventario:editar', 'productos:ver'];
const confirmLast = () => vi.mocked(Alert.alert).mock.calls.at(-1)![2]!.at(-1)!.onPress!();

const p1 = {
  id: 's1',
  productoId: 'p1',
  almacenId: 'a1',
  cantidad: 10,
  cantidadReservada: 2,
  cantidadDisponible: 8,
  producto: { id: 'p1', nombre: 'Cargador', codigo: 'C1', stockMinimo: 2, stockMaximo: null },
};
const p2 = {
  id: 's2',
  productoId: 'p2',
  almacenId: 'a1',
  cantidad: 1,
  cantidadReservada: 0,
  cantidadDisponible: 1,
  producto: { id: 'p2', nombre: 'Cable USB', codigo: 'C2', stockMinimo: 3, stockMaximo: null },
};
const movimientoRaw = {
  id: 'm1',
  productoId: 'p1',
  almacenId: 'a1',
  tipo: 'ajuste',
  cantidad: 7,
  cantidadAnterior: 10,
  cantidadNueva: 7,
  observaciones: 'Conteo físico: faltaban 3',
  usuarioId: 'u1',
  createdAt: '2026-11-20T15:04:00.000Z',
  productoNombre: 'Cargador',
  almacenNombre: 'Principal',
};
let bajo: unknown[];

beforeEach(() => {
  vi.clearAllMocks();
  (SecureStore as unknown as { __store: Map<string, string> }).__store.clear();
  useInventarioStore.setState({ almacenPorEmpresa: {}, cargadas: {} });
  signInAs(makeUser(TODOS, ['inventario']));
  useLocalSearchParams.mockReturnValue({});
  bajo = [{ ...p2, almacen: { id: 'a1', nombre: 'Principal', codigo: '01' } }];
  apiFetch.mockImplementation(async (path: string) => {
    if (path === '/almacenes')
      return [
        { id: 'a1', codigo: '01', nombre: 'Principal', activo: true },
        { id: 'a2', codigo: '02', nombre: 'Bodega', activo: true },
        { id: 'a3', codigo: '03', nombre: 'Cerrado', activo: false },
      ];
    if (path === '/stock/bajo') return bajo;
    if (path.startsWith('/stock/almacen/a1?')) return { stocks: [p1, p2], total: 2 };
    if (path.startsWith('/stock/almacen/a2?')) return { stocks: [], total: 0 };
    if (path.startsWith('/productos/buscar'))
      return [
        { id: 'p1', nombre: 'Cargador', codigo: 'C1', codigoBarras: '770', precioVenta: 1, puntaje: 1 },
        { id: 'p3', nombre: 'Cargador rápido', codigo: 'C3', codigoBarras: null, precioVenta: 1, puntaje: 0.8 },
      ];
    if (path.endsWith('/por-productos')) {
      const { producto: _omit, ...sinProducto } = p1;
      return { stocks: [sinProducto] };
    }
    if (path.startsWith('/movimientos?')) return { movimientos: [movimientoRaw], total: 1 };
    return {};
  });
});

const stockItem = (patch: Partial<StockItem> = {}): StockItem => ({
  ...toStockItem(p1),
  ...patch,
});

describe('adapters de inventario', () => {
  it('normaliza el stock y marca stock bajo con la regla del backend (cantidad ≤ mínimo)', () => {
    expect(toStockItem(p1)).toMatchObject({ nombre: 'Cargador', disponible: 8, reservada: 2, bajo: false });
    expect(toStockItem(p2).bajo).toBe(true);
    const sinDisponible = toStockItem({ productoId: 'x', almacenId: 'a1', cantidad: '5', cantidadReservada: 1 });
    expect(sinDisponible).toMatchObject({ cantidad: 5, disponible: 4, stockMinimo: null, bajo: false, nombre: 'Producto' });
  });

  it('stock de productos buscados: POST por-productos y 0 para los que no tienen registro', async () => {
    const items = await fetchStockDeProductos(
      'a1',
      [
        { id: 'p1', nombre: 'Cargador', codigo: 'C1', codigoBarras: null },
        { id: 'p3', nombre: 'Nuevo', codigo: null, codigoBarras: null },
      ],
      new Set(['p3:a1']),
    );
    expect(apiFetch).toHaveBeenCalledWith('/stock/almacen/a1/por-productos', {
      method: 'POST',
      body: { productoIds: ['p1', 'p3'] },
    });
    expect(items[0]).toMatchObject({ nombre: 'Cargador', cantidad: 10, sinRegistro: false });
    expect(items[1]).toMatchObject({ nombre: 'Nuevo', cantidad: 0, disponible: 0, sinRegistro: true, bajo: true });
  });

  it('cada tipo va a su endpoint con el DTO del backend', async () => {
    const base = { productoId: 'p1', almacenId: 'a1', cantidad: 4 };
    await registrarMovimiento({ ...base, tipo: 'entrada', observaciones: ' Compra ' });
    expect(apiFetch).toHaveBeenLastCalledWith('/movimientos/entrada', {
      method: 'POST',
      body: { ...base, observaciones: 'Compra' },
    });
    await registrarMovimiento({ ...base, tipo: 'salida', observaciones: '  ' });
    expect(apiFetch).toHaveBeenLastCalledWith('/movimientos/salida', { method: 'POST', body: base });
    await registrarMovimiento({ ...base, tipo: 'ajuste' });
    expect(apiFetch).toHaveBeenLastCalledWith('/stock/ajustar', {
      method: 'POST',
      body: { productoId: 'p1', almacenId: 'a1', nuevaCantidad: 4 },
    });
    await registrarMovimiento({ ...base, tipo: 'transferencia', almacenDestinoId: 'a2' });
    expect(apiFetch).toHaveBeenLastCalledWith('/stock/transferir', {
      method: 'POST',
      body: { productoId: 'p1', almacenOrigenId: 'a1', almacenDestinoId: 'a2', cantidad: 4 },
    });
  });

  it('valida cantidades, reservas, disponible y destino', () => {
    const v = (tipo: 'entrada' | 'salida' | 'ajuste' | 'transferencia', cantidad: number, extra = {}) =>
      validarMovimiento({ tipo, cantidad, stock: stockItem(), almacenId: 'a1', almacenDestinoId: null, ...extra });
    expect(v('entrada', NaN)).toBe('Escribe la cantidad.');
    expect(v('entrada', 0)).toBe('La cantidad debe ser mayor a 0.');
    expect(v('entrada', 500)).toBeNull();
    expect(v('salida', 9)).toBe('Solo hay 8 disponible(s).');
    expect(v('salida', 8)).toBeNull();
    expect(v('ajuste', 1)).toBe('No puede ser menor a lo reservado (2).');
    expect(v('ajuste', 10)).toBe('La cantidad contada es igual a la actual.');
    expect(v('ajuste', 0, { stock: stockItem({ reservada: 0, cantidad: 0, sinRegistro: true }) })).toBeNull();
    expect(v('transferencia', 3)).toBe('Elige el almacén destino.');
    expect(v('transferencia', 3, { almacenDestinoId: 'a1' })).toBe('El almacén destino debe ser distinto al de origen.');
    expect(v('transferencia', 3, { almacenDestinoId: 'a2' })).toBeNull();
    expect(v('entrada', 1, { stock: null })).toBe('Elige un producto.');
    expect(v('entrada', 1, { almacenId: null })).toBe('Elige un almacén.');
  });

  it('historial: filtros en la URL y mapeo de traslados', async () => {
    const r = await fetchMovimientos({ almacenId: 'a1', productoId: null, tipo: 'salida' }, 2);
    expect(apiFetch).toHaveBeenCalledWith('/movimientos?pagina=2&limite=20&almacenId=a1&tipo=salida');
    expect(r.movimientos[0]).toMatchObject({ tipo: 'ajuste', productoNombre: 'Cargador', usuarioNombre: null });
    const t = toMovimiento({
      ...movimientoRaw,
      tipo: 'TRANSFERENCIA',
      almacenDestinoNombre: 'Bodega',
      cantidadAnteriorDestino: 0,
      cantidadNuevaDestino: '3',
    });
    expect(t).toMatchObject({ tipo: 'transferencia', almacenDestinoNombre: 'Bodega', cantidadNuevaDestino: 3 });
  });
});

describe('pantalla de stock', () => {
  it('muestra disponible, reservado y total, y resalta el stock bajo', async () => {
    const view = render(withQuery(<InventarioStockScreen />));
    await waitFor(() => view.getByText('Cargador'));
    view.getByText('Almacén: Principal');
    expect(view.queryByText('Cerrado')).toBeNull();
    view.getByProps({ accessibilityLabel: 'Disponible: 8' });
    view.getByText('Reservado: 2 · Total: 10');
    view.getByText('Mínimo 3');
    expect(view.queryAllByText('Pocas unidades')).toHaveLength(1);
    view.getByProps({ accessibilityLabel: 'Bajo mínimo: 1' });
    view.press('Stock bajo');
    await waitFor(() => view.getByText('1 producto(s) en o por debajo del mínimo.'));
    expect(view.queryByText('Cargador')).toBeNull();
    view.getByText('Cable USB');
  });

  it('recuerda el último almacén elegido', async () => {
    const view = render(withQuery(<InventarioStockScreen />));
    await waitFor(() => view.getByText('Cargador'));
    view.press('Bodega');
    await waitFor(() => view.getByText('No hay stock registrado en este almacén.'));
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith('vexto_inventario_almacen_e1', 'a2');
    view.unmount();
    useInventarioStore.setState({ almacenPorEmpresa: {}, cargadas: {} });
    const otra = render(withQuery(<InventarioStockScreen />));
    await waitFor(() => otra.getByText('Almacén: Bodega'));
  });

  it('busca con la búsqueda tolerante y muestra en 0 los productos sin stock', async () => {
    const view = render(withQuery(<InventarioStockScreen />));
    await waitFor(() => view.getByText('Cargador'));
    view.changeText({ placeholder: 'Nombre, código o código de barras' }, 'cargdor');
    await waitFor(() => view.getByText('Cargador rápido'));
    expect(apiFetch).toHaveBeenCalledWith('/productos/buscar?q=cargdor&limite=20');
    view.getByText('Sin stock registrado en este almacén.');
    expect(view.queryByText('Cable USB')).toBeNull();
  });

  it('el escaneo busca por el código leído', async () => {
    const view = render(withQuery(<InventarioStockScreen />));
    await waitFor(() => view.getByText('Cargador'));
    view.press(view.getByProps({ accessibilityLabel: 'Escanear código de barras' }));
    scanner.onCode!('770');
    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith('/productos/buscar?q=770&limite=20'));
  });

  it('acciones según permisos y navegación con el producto', async () => {
    const view = render(withQuery(<InventarioStockScreen />));
    await waitFor(() => view.getByText('Cargador'));
    view.press(view.getByProps({ accessibilityLabel: 'Movimiento de Cargador' }));
    expect(router.push).toHaveBeenLastCalledWith(
      '/(app)/inventario/movimiento?productoId=p1&almacenId=a1&nombre=Cargador&codigo=C1',
    );
    view.unmount();

    signInAs(makeUser(['inventario:ver'], ['inventario']));
    const soloVer = render(withQuery(<InventarioStockScreen />));
    await waitFor(() => soloVer.getByText('Cargador'));
    expect(soloVer.queryByText('Registrar movimiento')).toBeNull();
    expect(soloVer.queryAll((n) => n.props.accessibilityLabel === 'Escanear código de barras')).toHaveLength(0);
    soloVer.press(soloVer.getByProps({ accessibilityLabel: 'Acciones' }));
    soloVer.getByText('Historial de movimientos');
    expect(soloVer.queryByText('Registrar movimiento')).toBeNull();
  });

  it('las acciones secundarias están en el botón flotante', async () => {
    const view = render(withQuery(<InventarioStockScreen />));
    await waitFor(() => view.getByText('Cargador'));
    expect(view.queryByText('Registrar movimiento')).toBeNull();
    view.press(view.getByProps({ accessibilityLabel: 'Acciones' }));
    view.press('Registrar movimiento');
    expect(router.push).toHaveBeenLastCalledWith('/(app)/inventario/movimiento');
    expect(view.queryByText('Registrar movimiento')).toBeNull();
    view.press(view.getByProps({ accessibilityLabel: 'Acciones' }));
    view.press('Historial de movimientos');
    expect(router.push).toHaveBeenLastCalledWith('/(app)/inventario/historial');
  });

  it('Acciones: nueva entrada de mercancía y entradas registradas según permisos', async () => {
    const view = render(withQuery(<InventarioStockScreen />));
    await waitFor(() => view.getByText('Cargador'));
    view.press(view.getByProps({ accessibilityLabel: 'Acciones' }));
    view.getByText('Salida, ajuste o traslado');
    view.press('Nueva entrada de mercancía');
    expect(router.push).toHaveBeenLastCalledWith('/(app)/inventario/entradas/nueva');
    view.press(view.getByProps({ accessibilityLabel: 'Acciones' }));
    view.press('Entradas registradas');
    expect(router.push).toHaveBeenLastCalledWith('/(app)/inventario/entradas');
    view.unmount();

    // Solo ajustes/traslados (inventario:editar): no registra entradas, sí las consulta.
    signInAs(makeUser(['inventario:ver', 'inventario:editar'], ['inventario']));
    const editor = render(withQuery(<InventarioStockScreen />));
    await waitFor(() => editor.getByText('Cargador'));
    editor.press(editor.getByProps({ accessibilityLabel: 'Acciones' }));
    expect(editor.queryByText('Nueva entrada de mercancía')).toBeNull();
    editor.getByText('Registrar movimiento');
    editor.getByText('Entradas registradas');
  });

  it('sin inventario:ver no consulta el stock', async () => {
    signInAs(makeUser(['pos:ver'], ['inventario']));
    const view = render(withQuery(<InventarioStockScreen />));
    view.getByText(/No tienes permiso para ver el inventario/);
    expect(apiFetch).not.toHaveBeenCalledWith('/stock/bajo');
  });
});

describe('nuevo movimiento', () => {
  const conProducto = () =>
    useLocalSearchParams.mockReturnValue({ productoId: 'p1', almacenId: 'a1', nombre: 'Cargador', codigo: 'C1' });

  it('registra una salida con motivo, confirmación y refresco del stock', async () => {
    conProducto();
    const view = render(withQuery(<InventarioMovimientoScreen />));
    await waitFor(() => view.getByText('Actual: total 10 · reservado 2 · disponible 8'));
    expect(view.isDisabled('Registrar salida')).toBe(true);
    view.changeText({ placeholder: 'Cantidad' }, '5');
    view.getByText('Quedará en 5 unidad(es).');
    view.press('Daño');
    view.changeText({ placeholder: 'Observaciones (opcional)' }, ' Caja rota ');
    view.press('Registrar salida');
    expect(vi.mocked(Alert.alert).mock.calls.at(-1)![1]).toBe(
      'Se registrará una salida de 5 unidad(es) de Cargador en Principal (quedará en 5).',
    );
    const llamadasPorProductos = apiFetch.mock.calls.filter(([p]) => String(p).endsWith('/por-productos')).length;
    confirmLast();
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/movimientos/salida', {
        method: 'POST',
        body: { productoId: 'p1', almacenId: 'a1', cantidad: 5, observaciones: 'Daño: Caja rota' },
      }),
    );
    await waitFor(() => view.getByText('Movimiento registrado (salida): Cargador quedó en 5 unidad(es).'));
    await waitFor(() =>
      expect(apiFetch.mock.calls.filter(([p]) => String(p).endsWith('/por-productos')).length).toBeGreaterThan(
        llamadasPorProductos,
      ),
    );
  });

  it('ajuste por conteo físico: valida lo reservado y fija la cantidad real', async () => {
    conProducto();
    useLocalSearchParams.mockReturnValue({ productoId: 'p1', almacenId: 'a1', nombre: 'Cargador', tipo: 'ajuste' });
    const view = render(withQuery(<InventarioMovimientoScreen />));
    await waitFor(() => view.getByText('Actual: total 10 · reservado 2 · disponible 8'));
    view.changeText({ placeholder: 'Cantidad real' }, '1');
    view.getByText('No puede ser menor a lo reservado (2).');
    expect(view.isDisabled('Registrar ajuste')).toBe(true);
    view.changeText({ placeholder: 'Cantidad real' }, '7');
    view.press('Conteo físico');
    view.press('Registrar ajuste');
    expect(vi.mocked(Alert.alert).mock.calls.at(-1)![1]).toBe(
      'Se fijará el stock de Cargador en Principal de 10 a 7 unidad(es).',
    );
    confirmLast();
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/stock/ajustar', {
        method: 'POST',
        body: { productoId: 'p1', almacenId: 'a1', nuevaCantidad: 7, observaciones: 'Conteo físico' },
      }),
    );
  });

  it('salida: no deja sacar más de lo disponible y muestra el error del backend', async () => {
    conProducto();
    const view = render(withQuery(<InventarioMovimientoScreen />));
    await waitFor(() => view.getByText('Actual: total 10 · reservado 2 · disponible 8'));
    view.press('Salida');
    view.changeText({ placeholder: 'Cantidad' }, '9');
    view.getByText('Solo hay 8 disponible(s).');
    expect(view.isDisabled('Registrar salida')).toBe(true);
    view.changeText({ placeholder: 'Cantidad' }, '3');
    const base = apiFetch.getMockImplementation()!;
    apiFetch.mockImplementation(async (path: string, init?: unknown) => {
      if (path === '/movimientos/salida') throw new ApiError(400, 'Stock insuficiente. Solicitado: 3');
      return base(path, init);
    });
    view.press('Registrar salida');
    confirmLast();
    await waitFor(() => view.getByText('Stock insuficiente. Solicitado: 3'));
  });

  it('elige el producto buscando y traslada a otro almacén', async () => {
    const view = render(withQuery(<InventarioMovimientoScreen />));
    await waitFor(() => view.getByText('Traslado'));
    view.press('Traslado');
    view.changeText({ placeholder: 'Nombre, código o código de barras' }, 'carg');
    await waitFor(() => view.getByText('Cargador rápido'));
    view.press(view.getByText('Cargador'));
    await waitFor(() => view.getByText('Actual: total 10 · reservado 2 · disponible 8'));
    view.changeText({ placeholder: 'Cantidad' }, '3');
    // Con dos almacenes, el destino queda elegido (el que no es el origen).
    view.getByText('Almacén destino: Bodega');
    view.press('Registrar traslado');
    expect(vi.mocked(Alert.alert).mock.calls.at(-1)![1]).toBe(
      'Se trasladarán 3 unidad(es) de Cargador de Principal a Bodega.',
    );
    confirmLast();
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/stock/transferir', {
        method: 'POST',
        body: { productoId: 'p1', almacenOrigenId: 'a1', almacenDestinoId: 'a2', cantidad: 3 },
      }),
    );
  });

  it('la entrada lleva al flujo de entrada de mercancía con el producto', async () => {
    conProducto();
    const view = render(withQuery(<InventarioMovimientoScreen />));
    await waitFor(() => view.getByText('Actual: total 10 · reservado 2 · disponible 8'));
    view.press('¿Llegó mercancía?');
    expect(router.push).toHaveBeenLastCalledWith(
      '/(app)/inventario/entradas/nueva?productoId=p1&nombre=Cargador&codigo=C1&almacenId=a1',
    );
    view.unmount();
    // Enlaces antiguos con tipo=entrada abren el nuevo flujo.
    useLocalSearchParams.mockReturnValue({ tipo: 'entrada' });
    render(withQuery(<InventarioMovimientoScreen />));
    await waitFor(() => expect(router.replace).toHaveBeenCalled());
    expect(String(router.replace.mock.calls.at(-1)![0])).toMatch(/^\/\(app\)\/inventario\/entradas\/nueva/);
  });

  it('solo muestra los tipos permitidos', async () => {
    signInAs(makeUser(['inventario:ver', 'inventario:crear', 'productos:ver'], ['inventario']));
    const view = render(withQuery(<InventarioMovimientoScreen />));
    await waitFor(() => view.getByText('Salida'));
    // La entrada ya no es un tipo de movimiento: tiene su propio flujo.
    expect(view.queryByText('Entrada')).toBeNull();
    view.getByText('¿Llegó mercancía?');
    expect(view.queryByText('Ajuste')).toBeNull();
    expect(view.queryByText('Traslado')).toBeNull();
    view.unmount();

    signInAs(makeUser(['inventario:ver'], ['inventario']));
    const sin = render(withQuery(<InventarioMovimientoScreen />));
    sin.getByText(/No tienes permiso para registrar movimientos/);
  });
});

describe('historial de movimientos', () => {
  it('lista por almacén con tipo, anterior → nueva, usuario y filtro de tipo', async () => {
    const view = render(withQuery(<InventarioHistorialScreen />));
    await waitFor(() => view.getByText('= 7'));
    view.getByText('Ajuste');
    expect(apiFetch).toHaveBeenCalledWith('/movimientos?pagina=1&limite=20&almacenId=a1');
    view.getByText('Principal · 10 → 7');
    view.getByText('Conteo físico: faltaban 3');
    view.getByText(/· Tú$/);
    view.press('Salidas');
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/movimientos?pagina=1&limite=20&almacenId=a1&tipo=salida'),
    );
  });

  it('filtra por el producto recibido desde el stock', async () => {
    useLocalSearchParams.mockReturnValue({ productoId: 'p1', nombre: 'Cargador' });
    const view = render(withQuery(<InventarioHistorialScreen />));
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/movimientos?pagina=1&limite=20&almacenId=a1&productoId=p1'),
    );
    view.press('Ver todos los productos');
    await waitFor(() => view.getByText('Filtrar por producto'));
  });
});
