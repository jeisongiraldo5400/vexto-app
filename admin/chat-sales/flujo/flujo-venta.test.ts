import { describe, expect, it } from 'vitest';

import {
  estadoInicial,
  leerNumero,
  opcionesActivas,
  reducir,
  sugerenciasRecibido,
  totalCarrito,
  type AccionOpcion,
  type ContextoChat,
  type EstadoChat,
  type Evento,
} from './flujo-venta';

const ctx: ContextoChat = {
  almacenes: [{ id: 'a1', nombre: 'Principal' }],
  metodos: [
    { id: 'ef', nombre: 'Efectivo', esEfectivo: true },
    { id: 'nq', nombre: 'Nequi', esEfectivo: false },
  ],
};
const papas = { id: 'p1', nombre: 'Papas fritas', precio: 2500 };
const gaseosa = { id: 'p2', nombre: 'Gaseosa', precio: 3000 };

function correr(eventos: Evento[], c: ContextoChat = ctx) {
  let estado: EstadoChat = estadoInicial();
  const efectos = [];
  for (const ev of eventos) {
    const r = reducir(estado, ev, c);
    estado = r.estado;
    if (r.efecto) efectos.push(r.efecto);
  }
  return { estado, efectos, ultimo: estado.mensajes[estado.mensajes.length - 1] };
}

const op = (accion: AccionOpcion): Evento => ({ tipo: 'opcion', accion });
const etiquetas = (e: EstadoChat) => opcionesActivas(e)?.opciones?.map((o) => o.etiqueta) ?? [];

describe('venta por chat paso a paso', () => {
  it('venta completa en efectivo: producto, cantidad, precio, cliente, pago, cambio y confirmación', () => {
    const { estado, efectos, ultimo } = correr([
      { tipo: 'iniciar' },
      { tipo: 'texto', texto: 'papas' },
      { tipo: 'productos', lista: [papas, gaseosa] },
      op({ t: 'producto', id: 'p1' }),
      { tipo: 'stock', productoId: 'p1', disponible: 50 },
      op({ t: 'cantidad', n: 10 }),
      op({ t: 'precio_usar' }),
      op({ t: 'cobrar' }),
      op({ t: 'sin_cliente' }),
      op({ t: 'metodo', id: 'ef' }),
      op({ t: 'recibido', monto: 30000 }),
      op({ t: 'confirmar' }),
    ]);
    expect(efectos).toEqual([
      { tipo: 'buscar_productos', texto: 'papas', almacenId: 'a1' },
      { tipo: 'cargar_stock', productoId: 'p1', almacenId: 'a1' },
      {
        tipo: 'crear_venta',
        venta: {
          almacenId: 'a1',
          items: [{ productoId: 'p1', cantidad: 10 }],
          pagos: [{ metodoPagoId: 'ef', monto: 25000, montoRecibido: 30000 }],
        },
      },
    ]);
    expect(estado.paso).toBe('enviando');
    expect(ultimo).toMatchObject({ de: 'yo', texto: 'Confirmar venta' });
    const resumen = estado.mensajes.find((m) => m.texto.startsWith('Resumen'))!.texto;
    expect(resumen).toMatch(/10 × Papas fritas/);
    expect(resumen).toMatch(/Cambio \$\s?5\.000/);

    const fin = reducir(estado, { tipo: 'venta_ok', numeroFactura: 'FAC-1', total: 25000 }, ctx).estado;
    expect(fin.paso).toBe('hecho');
    expect(fin.mensajes.at(-1)).toMatchObject({ exito: true });
    expect(etiquetas(fin)).toEqual(['Nueva venta']);
  });

  it('cantidades del 1 al 10 en botones, limitadas al stock, y "Otra cantidad" si hay más', () => {
    const base = [
      { tipo: 'iniciar' } as Evento,
      { tipo: 'texto', texto: 'papas' } as Evento,
      { tipo: 'productos', lista: [papas] } as Evento,
    ];
    const pocas = correr([...base, { tipo: 'stock', productoId: 'p1', disponible: 3 }]);
    expect(etiquetas(pocas.estado)).toEqual(['1', '2', '3']);
    const muchas = correr([...base, { tipo: 'stock', productoId: 'p1', disponible: 40 }]);
    expect(etiquetas(muchas.estado)).toHaveLength(11);
    expect(etiquetas(muchas.estado).at(-1)).toBe('Otra cantidad');
    // Escribir más de lo disponible no se acepta.
    const mucho = reducir(muchas.estado, { tipo: 'texto', texto: '41' }, ctx).estado;
    expect(mucho.paso).toBe('cantidad');
    expect(mucho.mensajes.at(-1)!.texto).toMatch(/Solo hay 40/);
    const ok = reducir(muchas.estado, { tipo: 'texto', texto: '25' }, ctx).estado;
    expect(ok.paso).toBe('precio');
    expect(ok.cantidad).toBe(25);
  });

  it('un solo resultado se elige directo; sin resultados vuelve a preguntar', () => {
    const uno = correr([{ tipo: 'iniciar' }, { tipo: 'texto', texto: 'papas' }, { tipo: 'productos', lista: [papas] }]);
    expect(uno.estado.paso).toBe('cargando_stock');
    expect(uno.efectos.at(-1)).toEqual({ tipo: 'cargar_stock', productoId: 'p1', almacenId: 'a1' });
    const ninguno = correr([{ tipo: 'iniciar' }, { tipo: 'texto', texto: 'zzz' }, { tipo: 'productos', lista: [] }]);
    expect(ninguno.estado.paso).toBe('producto');
    expect(ninguno.ultimo.texto).toMatch(/No encontré/);
  });

  it('precio cambiado se envía como precioUnitario; varios productos y quitar del carrito', () => {
    const { estado } = correr([
      { tipo: 'iniciar' },
      { tipo: 'texto', texto: 'papas' },
      { tipo: 'productos', lista: [papas] },
      { tipo: 'stock', productoId: 'p1', disponible: 50 },
      op({ t: 'cantidad', n: 2 }),
      op({ t: 'precio_cambiar' }),
      { tipo: 'texto', texto: '$2.000' },
      op({ t: 'otro_producto' }),
      { tipo: 'texto', texto: 'gaseosa' },
      { tipo: 'productos', lista: [gaseosa] },
      { tipo: 'stock', productoId: 'p2', disponible: 5 },
      op({ t: 'cantidad', n: 1 }),
      op({ t: 'precio_usar' }),
    ]);
    expect(estado.carrito.map((l) => [l.producto.id, l.cantidad, l.precio])).toEqual([
      ['p1', 2, 2000],
      ['p2', 1, 3000],
    ]);
    expect(totalCarrito(estado.carrito)).toBe(7000);
    const quitado = reducir(estado, op({ t: 'quitar', productoId: 'p1' }), ctx).estado;
    expect(quitado.carrito.map((l) => l.producto.id)).toEqual(['p2']);

    const venta = correr([], ctx);
    expect(venta.estado.paso).toBe('producto');
    let e = estado;
    for (const ev of [op({ t: 'cobrar' }), op({ t: 'sin_cliente' }), op({ t: 'metodo', id: 'nq' }), op({ t: 'confirmar' })]) {
      const r = reducir(e, ev, ctx);
      e = r.estado;
      if (r.efecto?.tipo === 'crear_venta') {
        expect(r.efecto.venta.items).toEqual([
          { productoId: 'p1', cantidad: 2, precioUnitario: 2000 },
          { productoId: 'p2', cantidad: 1 },
        ]);
        // Nequi no lleva monto recibido.
        expect(r.efecto.venta.pagos).toEqual([{ metodoPagoId: 'nq', monto: 7000 }]);
      }
    }
    expect(e.paso).toBe('enviando');
  });

  it('cliente buscado, efectivo insuficiente y error del servidor vuelven al paso correcto', () => {
    let { estado } = correr([
      { tipo: 'iniciar' },
      { tipo: 'texto', texto: 'papas' },
      { tipo: 'productos', lista: [papas] },
      { tipo: 'stock', productoId: 'p1', disponible: 5 },
      op({ t: 'cantidad', n: 2 }),
      op({ t: 'precio_usar' }),
      op({ t: 'cobrar' }),
      op({ t: 'buscar_cliente' }),
    ]);
    const busca = reducir(estado, { tipo: 'texto', texto: 'ana' }, ctx);
    expect(busca.efecto).toEqual({ tipo: 'buscar_clientes', texto: 'ana' });
    estado = reducir(busca.estado, { tipo: 'clientes', lista: [{ id: 'c1', nombre: 'Ana Pérez' }] }, ctx).estado;
    estado = reducir(estado, op({ t: 'cliente', id: 'c1' }), ctx).estado;
    expect(estado.cliente?.nombre).toBe('Ana Pérez');
    estado = reducir(estado, op({ t: 'metodo', id: 'ef' }), ctx).estado;
    expect(etiquetas(estado)[0]).toMatch(/Exacto/);
    const poco = reducir(estado, { tipo: 'texto', texto: '1000' }, ctx).estado;
    expect(poco.paso).toBe('recibido');
    expect(poco.mensajes.at(-1)!.texto).toMatch(/al menos/);
    estado = reducir(estado, op({ t: 'recibido', monto: 5000 }), ctx).estado;
    const enviando = reducir(estado, op({ t: 'confirmar' }), ctx);
    expect(enviando.efecto).toMatchObject({ tipo: 'crear_venta', venta: { clienteId: 'c1' } });
    const error = reducir(enviando.estado, { tipo: 'error', mensaje: 'Debes abrir tu caja' }, ctx).estado;
    expect(error.paso).toBe('confirmar');
    expect(error.mensajes.some((m) => m.error && m.texto === 'Debes abrir tu caja')).toBe(true);
    expect(etiquetas(error)).toContain('Confirmar venta');
  });

  it('con varios almacenes pregunta primero desde cuál vender y lo recuerda en la siguiente venta', () => {
    const dos: ContextoChat = { ...ctx, almacenes: [{ id: 'a1', nombre: 'Principal' }, { id: 'a2', nombre: 'Bodega' }] };
    let { estado } = correr([{ tipo: 'iniciar' }], dos);
    expect(estado.paso).toBe('almacen');
    expect(etiquetas(estado)).toEqual(['Principal', 'Bodega']);
    estado = reducir(estado, op({ t: 'almacen', id: 'a2' }), dos).estado;
    expect(estado.almacen?.id).toBe('a2');
    const busca = reducir(estado, { tipo: 'texto', texto: 'papas' }, dos);
    expect(busca.efecto).toEqual({ tipo: 'buscar_productos', texto: 'papas', almacenId: 'a2' });
    const nueva = reducir(busca.estado, op({ t: 'cancelar' }), dos).estado;
    expect(nueva.almacen?.id).toBe('a2');
    expect(nueva.paso).toBe('producto');
  });

  it('utilidades', () => {
    expect(leerNumero('$2.500')).toBe(2500);
    expect(leerNumero('10 unidades')).toBe(10);
    expect(leerNumero('muchas')).toBeNull();
    expect(sugerenciasRecibido(25000)).toEqual([25000, 30000, 40000, 50000]);
    expect(sugerenciasRecibido(50000)).toEqual([50000, 60000, 100000]);
  });
});
