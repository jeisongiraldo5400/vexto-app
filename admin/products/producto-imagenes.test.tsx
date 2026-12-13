import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeUser, signInAs, withQuery } from '@/test-utils/fixtures';
import { render, waitFor } from '@/test-utils/renderer';

import {
  base64Puro,
  fetchProductoImagenes,
  idsConPrincipal,
  idsMovido,
  ordenarProductoImagenes,
  subirProductoImagen,
  type ProductoImagen,
} from './adapters/producto-imagenes.adapter';
import { ProductPhotosSection, TEXTO_GUIA_FOTOS } from './components/product-photos-section';
import { productsQueryKeys } from './hooks/query-keys';

const { apiFetch } = vi.hoisted(() => ({ apiFetch: vi.fn() }));
vi.mock('@/core/http/api', async () => ({ ...(await import('@/core/http/api-error')), apiFetch }));

const img = (id: string, orden: number, patch: Partial<ProductoImagen> = {}): ProductoImagen => ({
  id,
  url: `https://cdn.test/${id}.webp`,
  orden,
  fondoRemovido: true,
  ancho: 1000,
  alto: 1000,
  createdAt: '2026-12-13T00:00:00Z',
  ...patch,
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe('adapter de imágenes del producto', () => {
  it('lista ordenada por orden y tolera respuestas que no son lista', async () => {
    apiFetch.mockResolvedValueOnce([img('b', 1), img('a', 0)]);
    expect((await fetchProductoImagenes('p 1')).map((i) => i.id)).toEqual(['a', 'b']);
    expect(apiFetch).toHaveBeenCalledWith('/productos/p%201/imagenes');
    apiFetch.mockResolvedValueOnce({});
    expect(await fetchProductoImagenes('p1')).toEqual([]);
  });

  it('sube base64 sin prefijo data:, JPEG y con quitarFondo', async () => {
    apiFetch.mockResolvedValue(img('a', 0));
    await subirProductoImagen('p1', { base64: 'data:image/jpeg;base64,QUJD', quitarFondo: false });
    expect(apiFetch).toHaveBeenCalledWith('/productos/p1/imagenes', {
      method: 'POST',
      body: { base64: 'QUJD', mime: 'image/jpeg', quitarFondo: false },
    });
    expect(base64Puro('QUJD')).toBe('QUJD');
  });

  it('reordena con PUT /orden', async () => {
    apiFetch.mockResolvedValue([img('b', 0), img('a', 1)]);
    const lista = await ordenarProductoImagenes('p1', ['b', 'a']);
    expect(apiFetch).toHaveBeenCalledWith('/productos/p1/imagenes/orden', { method: 'PUT', body: { ids: ['b', 'a'] } });
    expect(lista.map((i) => i.id)).toEqual(['b', 'a']);
  });

  it('calcula el nuevo orden para principal y mover', () => {
    const lista = [img('a', 0), img('b', 1), img('c', 2)];
    expect(idsConPrincipal(lista, 'c')).toEqual(['c', 'a', 'b']);
    expect(idsMovido(lista, 'b', -1)).toEqual(['b', 'a', 'c']);
    expect(idsMovido(lista, 'c', 1)).toEqual(['a', 'b', 'c']);
    expect(idsMovido(lista, 'a', -1)).toEqual(['a', 'b', 'c']);
  });

  it('la clave de imágenes cuelga de productos (se invalida con el catálogo)', () => {
    expect(productsQueryKeys.imagenes('p1')).toEqual(['productos', 'imagenes', 'p1']);
  });
});

describe('ProductPhotosSection', () => {
  it('con permiso de editar muestra la guía, el aviso de mínimo y el botón de cámara', async () => {
    signInAs(makeUser(['productos:ver', 'productos:editar'], ['inventario']));
    apiFetch.mockResolvedValue([img('a', 0), img('b', 1)]);
    const view = render(withQuery(<ProductPhotosSection productoId="p1" canEdit />));
    await waitFor(() => view.getByText('Principal'));
    expect(view.text()).toContain(TEXTO_GUIA_FOTOS);
    expect(view.text()).toContain('Tiene 2 de 3 fotos recomendadas.');
    expect(view.getByProps({ accessibilityLabel: 'Tomar foto' })).toBeTruthy();
    expect(view.queryAll((n) => n.type === 'ExpoImage')).toHaveLength(2);
  });

  it('sin permiso solo muestra las fotos', async () => {
    signInAs(makeUser(['productos:ver'], ['inventario']));
    apiFetch.mockResolvedValue([img('a', 0), img('b', 1), img('c', 2)]);
    const view = render(withQuery(<ProductPhotosSection productoId="p1" canEdit={false} />));
    await waitFor(() => view.getByText('Principal'));
    expect(view.queryByText(TEXTO_GUIA_FOTOS)).toBeNull();
    expect(view.queryAll((n) => n.props.accessibilityLabel === 'Tomar foto')).toHaveLength(0);
  });

  it('con 6 fotos desactiva la cámara', async () => {
    signInAs(makeUser(['productos:ver', 'productos:editar'], ['inventario']));
    apiFetch.mockResolvedValue([0, 1, 2, 3, 4, 5].map((n) => img(`i${n}`, n)));
    const view = render(withQuery(<ProductPhotosSection productoId="p1" canEdit />));
    await waitFor(() => view.getByText('Principal'));
    const boton = view.getByProps({ accessibilityLabel: 'Máximo 6 fotos' });
    expect(boton.props.disabled).toBe(true);
  });

  it('hacer principal envía el nuevo orden', async () => {
    signInAs(makeUser(['productos:ver', 'productos:editar'], ['inventario']));
    apiFetch.mockImplementation(async (url: string, init?: { method?: string }) =>
      init?.method === 'PUT' ? [img('b', 0), img('a', 1)] : [img('a', 0), img('b', 1)],
    );
    const view = render(withQuery(<ProductPhotosSection productoId="p1" canEdit />));
    await waitFor(() => view.getByText('Principal'));
    view.press(view.getByProps({ accessibilityLabel: 'Ver foto 2' }));
    await waitFor(() => view.getByText('Foto 2 de 2 · Sin fondo'));
    view.press(view.getByProps({ accessibilityLabel: 'Hacer principal' }));
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/productos/p1/imagenes/orden', { method: 'PUT', body: { ids: ['b', 'a'] } }),
    );
  });
});

describe('ProductRow · miniatura', () => {
  it('muestra la foto principal solo si el producto tiene imagenUrl', async () => {
    const { ProductRow } = await import('./components/product-row');
    const base = { id: 'p1', codigo: 'C1', codigoBarras: null, nombre: 'Cargador', precioVenta: 1000, unidadMedidaId: 'u', estado: 'activo' };
    const con = render(<ProductRow producto={{ ...base, imagenUrl: 'https://cdn.test/a.webp' }} onPress={() => {}} />);
    expect(con.getByProps({ accessibilityLabel: 'Foto de Cargador' }).props.source).toEqual({ uri: 'https://cdn.test/a.webp' });
    con.unmount();
    const sin = render(<ProductRow producto={base} onPress={() => {}} />);
    expect(sin.queryAll((n) => n.type === 'ExpoImage')).toHaveLength(0);
  });
});
