import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/core/http/api-error';
import { makeUser, signInAs, withQuery } from '@/test-utils/fixtures';
import { render, waitFor } from '@/test-utils/renderer';

import ChatVentaScreen from './index';
import { useChatStore } from './store/chat-store';

const { apiFetch } = vi.hoisted(() => ({ apiFetch: vi.fn() }));
vi.mock('@/core/http/api', async () => ({ ...(await import('@/core/http/api-error')), apiFetch }));

const productos = [
  { id: 'p1', codigo: 'P1', codigoBarras: null, nombre: 'Papas fritas', precioVenta: 2500, unidadMedidaId: 'u', estado: 'activo' },
  { id: 'p2', codigo: 'P2', codigoBarras: null, nombre: 'Papas criollas', precioVenta: 3000, unidadMedidaId: 'u', estado: 'activo' },
];

let ventaError: unknown = null;

beforeEach(() => {
  vi.clearAllMocks();
  ventaError = null;
  useChatStore.getState().clearChat();
  signInAs(makeUser(['ventas:crear', 'pos:crear'], ['ventas', 'pos', 'chat_ventas']));
  apiFetch.mockImplementation(async (path: string, init?: { method?: string; body?: unknown }) => {
    if (path === '/almacenes') return [{ id: 'a1', codigo: '01', nombre: 'Principal', activo: true }];
    if (path === '/metodos-pago') {
      return [
        { id: 'ef', nombre: 'Efectivo', codigo: '0001', estado: 'activo', esEfectivo: true },
        { id: 'nq', nombre: 'Nequi', codigo: 'nequi', estado: 'activo', esEfectivo: false },
        { id: 'cr', nombre: 'Crédito', codigo: 'credito', estado: 'activo', esEfectivo: false },
      ];
    }
    if (path.startsWith('/productos/buscar?')) return productos;
    if (path === '/stock/producto/p1/almacen/a1') return { cantidad: 40, cantidadReservada: 0, cantidadDisponible: 40 };
    if (path === '/ventas' && init?.method === 'POST') {
      if (ventaError) throw ventaError;
      return { id: 'v1', numeroFactura: 'FAC-2026-000300', items: [], total: 25000 };
    }
    return {};
  });
});

describe('venta por chat guiada (sin IA)', () => {
  it('vende paso a paso con botones: producto, cantidad, precio, cliente, efectivo y confirmación', async () => {
    const view = render(withQuery(<ChatVentaScreen />));
    await waitFor(() => view.getByText(/¿Qué producto buscas\?/));

    view.changeText({ accessibilityLabel: 'Mensaje' }, 'papas');
    view.fire(view.getByProps({ accessibilityLabel: 'Mensaje' }), 'onSubmitEditing');
    await waitFor(() => view.getByText('Elige el producto:'));
    expect(apiFetch).toHaveBeenCalledWith(expect.stringMatching(/^\/productos\/buscar\?q=papas/));

    view.press('Papas fritas');
    await waitFor(() => view.getByText(/Hay 40 disponibles/));
    view.press('10');
    await waitFor(() => view.getByText(/Precio de Papas fritas/));
    view.press(/^Usar \$/);
    await waitFor(() => view.getByText(/Agregado: 10 × Papas fritas/));
    view.press('Cobrar');
    view.press('Sin cliente');
    await waitFor(() => view.getByText(/¿Cómo paga\?/));
    // Crédito interno no se ofrece en la venta de contado.
    expect(view.queryAllByText('Crédito')).toHaveLength(0);
    view.press('Efectivo');
    await waitFor(() => view.getByText(/¿Con cuánto paga\?/));
    view.press(/^\$\s?30\.000$/);
    await waitFor(() => view.getByText(/Cambio \$\s?5\.000/));
    view.press('Confirmar venta');

    await waitFor(() => view.getByText(/Venta FAC-2026-000300 registrada/));
    const venta = apiFetch.mock.calls.find(([p, i]) => p === '/ventas' && i?.method === 'POST')!;
    expect(venta[1].body).toEqual({
      almacenId: 'a1',
      items: [{ productoId: 'p1', cantidad: 10 }],
      pagos: [{ metodoPagoId: 'ef', monto: 25000, montoRecibido: 30000 }],
    });
    // Nada de inteligencia artificial: no se llama al endpoint del chat con IA.
    expect(apiFetch.mock.calls.some(([p]) => String(p).includes('chat-ventas'))).toBe(false);
    expect(view.getByText('Nueva venta')).toBeTruthy();
  });

  it('si la venta falla muestra el error y deja reintentar desde el resumen', async () => {
    ventaError = new ApiError(409, 'Debes abrir tu caja antes de registrar cobros', { code: 'CAJA_NO_ABIERTA' });
    const view = render(withQuery(<ChatVentaScreen />));
    await waitFor(() => view.getByText(/¿Qué producto buscas\?/));
    view.changeText({ accessibilityLabel: 'Mensaje' }, 'papas');
    view.fire(view.getByProps({ accessibilityLabel: 'Mensaje' }), 'onSubmitEditing');
    await waitFor(() => view.getByText('Elige el producto:'));
    view.press('Papas fritas');
    await waitFor(() => view.getByText(/Hay 40 disponibles/));
    view.press('2');
    await waitFor(() => view.getByText(/Precio de Papas fritas/));
    view.press(/^Usar \$/);
    await waitFor(() => view.getByText('Cobrar'));
    view.press('Cobrar');
    view.press('Sin cliente');
    await waitFor(() => view.getByText('Nequi'));
    view.press('Nequi');
    await waitFor(() => view.getByText('Confirmar venta'));
    view.press('Confirmar venta');
    await waitFor(() => view.getByText('Debes abrir tu caja antes de registrar cobros'));
    await waitFor(() => expect(view.queryAllByText('Confirmar venta').length).toBeGreaterThan(1));
  });
});
