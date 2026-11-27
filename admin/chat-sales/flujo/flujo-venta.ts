import { formatCurrency } from '@/core/format';

/**
 * Venta por chat guiada, paso a paso, sin inteligencia artificial: el "bot" pregunta y el
 * vendedor responde con botones o escribiendo. Es una máquina de estados pura (sin red ni
 * pantalla): la pantalla le pasa eventos y ejecuta los efectos que devuelve (buscar productos,
 * consultar stock, buscar clientes, crear la venta).
 *
 *   almacén? → producto → cantidad → precio → ¿algo más? → cliente → pago → (recibido) → confirmar
 */

export type ProductoChat = {
  id: string;
  nombre: string;
  codigo?: string;
  precio: number;
};

export type LineaChat = {
  producto: ProductoChat;
  cantidad: number;
  precio: number;
};

export type ClienteChat = { id: string; nombre: string; documento?: string };

export type MetodoChat = { id: string; nombre: string; esEfectivo: boolean };

export type AlmacenChat = { id: string; nombre: string };

export type AccionOpcion =
  | { t: 'almacen'; id: string }
  | { t: 'producto'; id: string }
  | { t: 'cantidad'; n: number }
  | { t: 'cantidad_otra' }
  | { t: 'precio_usar' }
  | { t: 'precio_cambiar' }
  | { t: 'otro_producto' }
  | { t: 'ver_carrito' }
  | { t: 'quitar'; productoId: string }
  | { t: 'cobrar' }
  | { t: 'sin_cliente' }
  | { t: 'buscar_cliente' }
  | { t: 'cliente'; id: string }
  | { t: 'metodo'; id: string }
  | { t: 'recibido'; monto: number }
  | { t: 'confirmar' }
  | { t: 'cancelar' }
  | { t: 'nueva_venta' };

export type Opcion = { etiqueta: string; detalle?: string; accion: AccionOpcion };

export type MensajeChat = {
  id: string;
  de: 'bot' | 'yo';
  texto: string;
  opciones?: Opcion[];
  /** Mensaje de error del bot (se pinta distinto). */
  error?: boolean;
  /** Venta registrada (mensaje final con su factura). */
  exito?: boolean;
};

export type Paso =
  | 'almacen'
  | 'producto'
  | 'elegir_producto'
  | 'cargando_stock'
  | 'cantidad'
  | 'precio'
  | 'precio_manual'
  | 'siguiente'
  | 'cliente'
  | 'cliente_buscar'
  | 'elegir_cliente'
  | 'pago'
  | 'recibido'
  | 'confirmar'
  | 'enviando'
  | 'hecho';

export type EstadoChat = {
  paso: Paso;
  mensajes: MensajeChat[];
  almacen: AlmacenChat | null;
  carrito: LineaChat[];
  candidatos: ProductoChat[];
  producto: ProductoChat | null;
  disponible: number;
  cantidad: number;
  clientes: ClienteChat[];
  cliente: ClienteChat | null;
  metodo: MetodoChat | null;
  recibido: number | null;
  /** Contador para ids de mensajes estables y únicos. */
  seq: number;
};

/** Datos de la empresa que el flujo necesita y no cambian durante la venta. */
export type ContextoChat = {
  almacenes: AlmacenChat[];
  metodos: MetodoChat[];
};

export type Evento =
  | { tipo: 'iniciar' }
  | { tipo: 'texto'; texto: string }
  | { tipo: 'opcion'; accion: AccionOpcion }
  | { tipo: 'productos'; lista: ProductoChat[] }
  | { tipo: 'stock'; productoId: string; disponible: number }
  | { tipo: 'clientes'; lista: ClienteChat[] }
  | { tipo: 'venta_ok'; numeroFactura: string; total: number }
  | { tipo: 'error'; mensaje: string };

export type Efecto =
  | { tipo: 'buscar_productos'; texto: string; almacenId: string }
  | { tipo: 'cargar_stock'; productoId: string; almacenId: string }
  | { tipo: 'buscar_clientes'; texto: string }
  | { tipo: 'crear_venta'; venta: VentaChat };

export type VentaChat = {
  almacenId: string;
  items: { productoId: string; cantidad: number; precioUnitario?: number }[];
  clienteId?: string;
  pagos: { metodoPagoId: string; monto: number; montoRecibido?: number }[];
};

export type Resultado = { estado: EstadoChat; efecto?: Efecto };

const MAX_CANTIDAD_BOTONES = 10;
const MAX_RESULTADOS = 8;

export function estadoInicial(): EstadoChat {
  return {
    paso: 'producto',
    mensajes: [],
    almacen: null,
    carrito: [],
    candidatos: [],
    producto: null,
    disponible: 0,
    cantidad: 0,
    clientes: [],
    cliente: null,
    metodo: null,
    recibido: null,
    seq: 0,
  };
}

export const totalCarrito = (carrito: LineaChat[]) =>
  carrito.reduce((t, l) => t + l.cantidad * l.precio, 0);

/** Número escrito por el vendedor: "10", "2.500", "$2,500", "2500 pesos". */
export function leerNumero(texto: string): number | null {
  const limpio = texto.replace(/[^\d]/g, '');
  if (!limpio) return null;
  const n = Number(limpio);
  return Number.isFinite(n) ? n : null;
}

/** Billetes sugeridos para "¿con cuánto paga?": exacto y los siguientes redondos. */
export function sugerenciasRecibido(total: number): number[] {
  const opciones = new Set<number>([total]);
  for (const paso of [10_000, 20_000, 50_000, 100_000]) {
    const redondo = Math.ceil(total / paso) * paso;
    if (redondo > total) opciones.add(redondo);
  }
  return [...opciones].sort((a, b) => a - b).slice(0, 4);
}

function bot(e: EstadoChat, texto: string, opciones?: Opcion[], extra?: Partial<MensajeChat>): EstadoChat {
  const seq = e.seq + 1;
  return { ...e, seq, mensajes: [...e.mensajes, { id: `b${seq}`, de: 'bot', texto, opciones, ...extra }] };
}

function yo(e: EstadoChat, texto: string): EstadoChat {
  const seq = e.seq + 1;
  return { ...e, seq, mensajes: [...e.mensajes, { id: `u${seq}`, de: 'yo', texto }] };
}

function resumenCarrito(carrito: LineaChat[]): string {
  return carrito
    .map((l) => `• ${l.cantidad} × ${l.producto.nombre} a ${formatCurrency(l.precio)} = ${formatCurrency(l.cantidad * l.precio)}`)
    .join('\n');
}

function preguntarProducto(e: EstadoChat, texto = '¿Qué producto buscas? Escribe el nombre o el código.'): EstadoChat {
  return bot({ ...e, paso: 'producto', producto: null, candidatos: [] }, texto);
}

function preguntarCantidad(e: EstadoChat): EstadoChat {
  const p = e.producto!;
  const enCarrito = e.carrito.find((l) => l.producto.id === p.id)?.cantidad ?? 0;
  const libre = Math.max(0, e.disponible - enCarrito);
  if (libre <= 0) {
    return preguntarProducto(
      e,
      `No hay unidades disponibles de ${p.nombre}${enCarrito ? ' (ya están todas en el carrito)' : ''}. Busca otro producto.`,
    );
  }
  const botones: Opcion[] = Array.from({ length: Math.min(MAX_CANTIDAD_BOTONES, libre) }, (_, i) => ({
    etiqueta: String(i + 1),
    accion: { t: 'cantidad', n: i + 1 },
  }));
  if (libre > MAX_CANTIDAD_BOTONES) botones.push({ etiqueta: 'Otra cantidad', accion: { t: 'cantidad_otra' } });
  return bot(
    { ...e, paso: 'cantidad' },
    `${p.nombre} · ${formatCurrency(p.precio)}\nHay ${libre} disponibles. ¿Cuántas?`,
    botones,
  );
}

function preguntarPrecio(e: EstadoChat): EstadoChat {
  const p = e.producto!;
  return bot({ ...e, paso: 'precio' }, `Precio de ${p.nombre}: ${formatCurrency(p.precio)} c/u.`, [
    { etiqueta: `Usar ${formatCurrency(p.precio)}`, accion: { t: 'precio_usar' } },
    { etiqueta: 'Cambiar precio', accion: { t: 'precio_cambiar' } },
  ]);
}

function agregarLinea(e: EstadoChat, precio: number): EstadoChat {
  const p = e.producto!;
  const existente = e.carrito.find((l) => l.producto.id === p.id && l.precio === precio);
  const carrito = existente
    ? e.carrito.map((l) => (l === existente ? { ...l, cantidad: l.cantidad + e.cantidad } : l))
    : [...e.carrito, { producto: p, cantidad: e.cantidad, precio }];
  const conLinea = { ...e, carrito, producto: null, cantidad: 0 };
  return preguntarSiguiente(
    conLinea,
    `Agregado: ${e.cantidad} × ${p.nombre} = ${formatCurrency(e.cantidad * precio)}.\nTotal: ${formatCurrency(totalCarrito(carrito))}. ¿Algo más?`,
  );
}

function preguntarSiguiente(e: EstadoChat, texto: string): EstadoChat {
  return bot({ ...e, paso: 'siguiente' }, texto, [
    { etiqueta: 'Otro producto', accion: { t: 'otro_producto' } },
    { etiqueta: 'Ver carrito', accion: { t: 'ver_carrito' } },
    { etiqueta: 'Cobrar', accion: { t: 'cobrar' } },
  ]);
}

function preguntarCliente(e: EstadoChat): EstadoChat {
  return bot({ ...e, paso: 'cliente' }, '¿A qué cliente le vendes?', [
    { etiqueta: 'Sin cliente', accion: { t: 'sin_cliente' } },
    { etiqueta: 'Buscar cliente', accion: { t: 'buscar_cliente' } },
  ]);
}

function preguntarPago(e: EstadoChat, ctx: ContextoChat): EstadoChat {
  const total = totalCarrito(e.carrito);
  if (ctx.metodos.length === 0) {
    return bot(e, 'No hay métodos de pago disponibles. Configúralos antes de vender.', undefined, { error: true });
  }
  return bot(
    { ...e, paso: 'pago' },
    `Total a cobrar: ${formatCurrency(total)}. ¿Cómo paga?`,
    ctx.metodos.map((m) => ({ etiqueta: m.nombre, accion: { t: 'metodo', id: m.id } })),
  );
}

function preguntarRecibido(e: EstadoChat): EstadoChat {
  const total = totalCarrito(e.carrito);
  return bot(
    { ...e, paso: 'recibido' },
    '¿Con cuánto paga? Elige o escribe el monto.',
    sugerenciasRecibido(total).map((monto) => ({
      etiqueta: monto === total ? `Exacto ${formatCurrency(monto)}` : formatCurrency(monto),
      accion: { t: 'recibido', monto },
    })),
  );
}

function preguntarConfirmacion(e: EstadoChat): EstadoChat {
  const total = totalCarrito(e.carrito);
  const lineas = [
    'Resumen de la venta:',
    resumenCarrito(e.carrito),
    `Total: ${formatCurrency(total)}`,
    `Cliente: ${e.cliente?.nombre ?? 'Sin cliente'}`,
    `Pago: ${e.metodo!.nombre}`,
  ];
  if (e.metodo!.esEfectivo && e.recibido != null) {
    lineas.push(`Recibe ${formatCurrency(e.recibido)} · Cambio ${formatCurrency(e.recibido - total)}`);
  }
  return bot({ ...e, paso: 'confirmar' }, lineas.join('\n'), [
    { etiqueta: 'Confirmar venta', accion: { t: 'confirmar' } },
    { etiqueta: 'Seguir agregando', accion: { t: 'otro_producto' } },
    { etiqueta: 'Cancelar venta', accion: { t: 'cancelar' } },
  ]);
}

function ventaDe(e: EstadoChat): VentaChat {
  const total = totalCarrito(e.carrito);
  return {
    almacenId: e.almacen!.id,
    items: e.carrito.map((l) => ({
      productoId: l.producto.id,
      cantidad: l.cantidad,
      ...(l.precio !== l.producto.precio ? { precioUnitario: l.precio } : {}),
    })),
    ...(e.cliente ? { clienteId: e.cliente.id } : {}),
    pagos: [
      {
        metodoPagoId: e.metodo!.id,
        monto: total,
        ...(e.metodo!.esEfectivo ? { montoRecibido: e.recibido ?? total } : {}),
      },
    ],
  };
}

/** Saludo inicial: si hay varios almacenes, primero se elige desde cuál se vende. */
function iniciar(ctx: ContextoChat, previo?: EstadoChat): EstadoChat {
  const base = { ...estadoInicial(), seq: previo?.seq ?? 0, mensajes: previo?.mensajes ?? [] };
  if (ctx.almacenes.length === 0) {
    return bot(base, 'No hay almacenes activos. Crea uno antes de vender.', undefined, { error: true });
  }
  // Se conserva el almacén elegido entre ventas.
  const almacen = previo?.almacen ?? (ctx.almacenes.length === 1 ? ctx.almacenes[0] : null);
  if (!almacen) {
    return bot({ ...base, paso: 'almacen' }, '¡Hola! ¿Desde qué almacén vendes?', ctx.almacenes.map((a) => ({
      etiqueta: a.nombre,
      accion: { t: 'almacen', id: a.id },
    })));
  }
  return preguntarProducto(
    { ...base, almacen },
    previo ? 'Nueva venta. ¿Qué producto buscas?' : '¡Hola! ¿Qué producto buscas? Escribe el nombre o el código.',
  );
}

export function reducir(e: EstadoChat, ev: Evento, ctx: ContextoChat): Resultado {
  switch (ev.tipo) {
    case 'iniciar':
      return { estado: iniciar(ctx) };
    case 'texto':
      return alEscribir(e, ev.texto.trim(), ctx);
    case 'opcion':
      return alElegir(e, ev.accion, ctx);
    case 'productos': {
      if (e.paso !== 'elegir_producto') return { estado: e };
      const lista = ev.lista.slice(0, MAX_RESULTADOS);
      if (lista.length === 0) {
        return { estado: preguntarProducto(e, 'No encontré productos parecidos. Prueba con otra palabra, una parte del nombre o el código.') };
      }
      if (lista.length === 1) {
        // Un solo resultado: se elige directo.
        return alElegir({ ...e, candidatos: lista }, { t: 'producto', id: lista[0].id }, ctx);
      }
      return {
        estado: bot({ ...e, candidatos: lista }, 'Elige el producto:', lista.map((p) => ({
          etiqueta: p.nombre,
          detalle: formatCurrency(p.precio),
          accion: { t: 'producto', id: p.id },
        }))),
      };
    }
    case 'stock': {
      if (e.paso !== 'cargando_stock' || e.producto?.id !== ev.productoId) return { estado: e };
      return { estado: preguntarCantidad({ ...e, disponible: ev.disponible }) };
    }
    case 'clientes': {
      if (e.paso !== 'elegir_cliente') return { estado: e };
      const lista = ev.lista.slice(0, MAX_RESULTADOS);
      if (lista.length === 0) {
        return {
          estado: bot({ ...e, paso: 'cliente' }, 'No encontré ese cliente.', [
            { etiqueta: 'Sin cliente', accion: { t: 'sin_cliente' } },
            { etiqueta: 'Buscar otro', accion: { t: 'buscar_cliente' } },
          ]),
        };
      }
      return {
        estado: bot({ ...e, clientes: lista }, 'Elige el cliente:', [
          ...lista.map((c) => ({
            etiqueta: c.nombre,
            detalle: c.documento,
            accion: { t: 'cliente', id: c.id } as AccionOpcion,
          })),
          { etiqueta: 'Sin cliente', accion: { t: 'sin_cliente' } },
        ]),
      };
    }
    case 'venta_ok': {
      const hecho = bot(
        { ...e, paso: 'hecho' },
        `✅ Venta ${ev.numeroFactura} registrada por ${formatCurrency(ev.total)}.`,
        [{ etiqueta: 'Nueva venta', accion: { t: 'nueva_venta' } }],
        { exito: true },
      );
      return { estado: hecho };
    }
    case 'error': {
      // Si falla al vender, se vuelve a la confirmación para reintentar o corregir.
      const paso: Paso = e.paso === 'enviando' ? 'confirmar' : e.paso === 'elegir_producto' || e.paso === 'cargando_stock' ? 'producto' : e.paso;
      const conError = bot({ ...e, paso }, ev.mensaje, undefined, { error: true });
      return { estado: paso === 'confirmar' ? preguntarConfirmacion(conError) : conError };
    }
  }
}

function alEscribir(e: EstadoChat, texto: string, ctx: ContextoChat): Resultado {
  if (!texto) return { estado: e };
  const conMio = yo(e, texto);
  switch (e.paso) {
    case 'producto':
    case 'elegir_producto':
    case 'siguiente':
    case 'hecho': {
      if (!e.almacen) return { estado: e };
      if (e.paso === 'hecho') {
        const nueva = iniciar(ctx, conMio);
        return { estado: { ...nueva, paso: 'elegir_producto' }, efecto: { tipo: 'buscar_productos', texto, almacenId: nueva.almacen!.id } };
      }
      return {
        estado: { ...conMio, paso: 'elegir_producto', producto: null },
        efecto: { tipo: 'buscar_productos', texto, almacenId: e.almacen.id },
      };
    }
    case 'cantidad': {
      const n = leerNumero(texto);
      if (!n) return { estado: bot(conMio, 'Escribe la cantidad como número, por ejemplo 10.') };
      return alElegir(conMio, { t: 'cantidad', n }, ctx, true);
    }
    case 'precio':
    case 'precio_manual': {
      const precio = leerNumero(texto);
      if (!precio) return { estado: bot(conMio, 'Escribe el precio como número, por ejemplo 2500.') };
      return { estado: agregarLinea(conMio, precio) };
    }
    case 'cliente':
    case 'cliente_buscar':
    case 'elegir_cliente':
      return { estado: { ...conMio, paso: 'elegir_cliente' }, efecto: { tipo: 'buscar_clientes', texto } };
    case 'recibido': {
      const monto = leerNumero(texto);
      if (!monto) return { estado: bot(conMio, 'Escribe el monto como número, por ejemplo 50000.') };
      return alElegir(conMio, { t: 'recibido', monto }, ctx, true);
    }
    default:
      return { estado: bot(conMio, 'Usa los botones para continuar.') };
  }
}

function alElegir(e: EstadoChat, a: AccionOpcion, ctx: ContextoChat, yaEscrito = false): Resultado {
  const conMio = (texto: string) => (yaEscrito ? e : yo(e, texto));
  switch (a.t) {
    case 'almacen': {
      const almacen = ctx.almacenes.find((x) => x.id === a.id);
      if (!almacen) return { estado: e };
      return { estado: preguntarProducto({ ...conMio(almacen.nombre), almacen }) };
    }
    case 'producto': {
      const producto = e.candidatos.find((p) => p.id === a.id);
      if (!producto || !e.almacen) return { estado: e };
      return {
        estado: { ...conMio(producto.nombre), paso: 'cargando_stock', producto },
        efecto: { tipo: 'cargar_stock', productoId: producto.id, almacenId: e.almacen.id },
      };
    }
    case 'cantidad': {
      if (!e.producto) return { estado: e };
      const enCarrito = e.carrito.find((l) => l.producto.id === e.producto!.id)?.cantidad ?? 0;
      const libre = e.disponible - enCarrito;
      const base = conMio(String(a.n));
      if (a.n < 1 || a.n > libre) {
        return { estado: bot(base, `Solo hay ${libre} disponibles. Elige una cantidad menor.`) };
      }
      return { estado: preguntarPrecio({ ...base, cantidad: a.n }) };
    }
    case 'cantidad_otra':
      return { estado: bot(conMio('Otra cantidad'), 'Escribe la cantidad.') };
    case 'precio_usar':
      return { estado: agregarLinea(conMio(`Usar ${formatCurrency(e.producto?.precio ?? 0)}`), e.producto!.precio) };
    case 'precio_cambiar':
      return { estado: bot({ ...conMio('Cambiar precio'), paso: 'precio_manual' }, 'Escribe el precio por unidad.') };
    case 'otro_producto':
      return { estado: preguntarProducto(conMio('Otro producto')) };
    case 'ver_carrito': {
      const base = conMio('Ver carrito');
      if (e.carrito.length === 0) return { estado: preguntarProducto(base, 'El carrito está vacío. ¿Qué producto buscas?') };
      return {
        estado: bot(
          { ...base, paso: 'siguiente' },
          `${resumenCarrito(e.carrito)}\nTotal: ${formatCurrency(totalCarrito(e.carrito))}`,
          [
            ...e.carrito.map((l) => ({ etiqueta: `Quitar ${l.producto.nombre}`, accion: { t: 'quitar', productoId: l.producto.id } as AccionOpcion })),
            { etiqueta: 'Otro producto', accion: { t: 'otro_producto' } },
            { etiqueta: 'Cobrar', accion: { t: 'cobrar' } },
          ],
        ),
      };
    }
    case 'quitar': {
      const linea = e.carrito.find((l) => l.producto.id === a.productoId);
      if (!linea) return { estado: e };
      const carrito = e.carrito.filter((l) => l.producto.id !== a.productoId);
      const base = { ...conMio(`Quitar ${linea.producto.nombre}`), carrito };
      if (carrito.length === 0) return { estado: preguntarProducto(base, 'Carrito vacío. ¿Qué producto buscas?') };
      return { estado: preguntarSiguiente(base, `Quitado. Total: ${formatCurrency(totalCarrito(carrito))}. ¿Algo más?`) };
    }
    case 'cobrar': {
      const base = conMio('Cobrar');
      if (e.carrito.length === 0) return { estado: preguntarProducto(base, 'Primero agrega un producto. ¿Qué producto buscas?') };
      return { estado: preguntarCliente(base) };
    }
    case 'sin_cliente':
      return { estado: preguntarPago({ ...conMio('Sin cliente'), cliente: null }, ctx) };
    case 'buscar_cliente':
      return { estado: bot({ ...conMio('Buscar cliente'), paso: 'cliente_buscar' }, 'Escribe el nombre o el documento del cliente.') };
    case 'cliente': {
      const cliente = e.clientes.find((c) => c.id === a.id);
      if (!cliente) return { estado: e };
      return { estado: preguntarPago({ ...conMio(cliente.nombre), cliente }, ctx) };
    }
    case 'metodo': {
      const metodo = ctx.metodos.find((m) => m.id === a.id);
      if (!metodo) return { estado: e };
      const base = { ...conMio(metodo.nombre), metodo, recibido: null };
      return { estado: metodo.esEfectivo ? preguntarRecibido(base) : preguntarConfirmacion(base) };
    }
    case 'recibido': {
      const total = totalCarrito(e.carrito);
      const base = conMio(formatCurrency(a.monto));
      if (a.monto < total) {
        return { estado: bot(base, `Debe ser al menos ${formatCurrency(total)}. ¿Con cuánto paga?`) };
      }
      return { estado: preguntarConfirmacion({ ...base, recibido: a.monto }) };
    }
    case 'confirmar': {
      if (!e.almacen || !e.metodo || e.carrito.length === 0) return { estado: e };
      return { estado: { ...conMio('Confirmar venta'), paso: 'enviando' }, efecto: { tipo: 'crear_venta', venta: ventaDe(e) } };
    }
    case 'cancelar':
      return { estado: iniciar(ctx, { ...conMio('Cancelar venta'), almacen: e.almacen }) };
    case 'nueva_venta':
      return { estado: iniciar(ctx, { ...conMio('Nueva venta'), almacen: e.almacen }) };
  }
}

/** Solo los botones del último mensaje del bot están activos (como en WhatsApp Business). */
export function opcionesActivas(e: EstadoChat): MensajeChat | null {
  const ultimo = e.mensajes[e.mensajes.length - 1];
  return ultimo?.de === 'bot' && ultimo.opciones?.length ? ultimo : null;
}

export function placeholderPara(paso: Paso): string {
  switch (paso) {
    case 'cantidad':
      return 'Escribe la cantidad…';
    case 'precio':
    case 'precio_manual':
      return 'Escribe el precio…';
    case 'cliente':
    case 'cliente_buscar':
    case 'elegir_cliente':
      return 'Nombre o documento del cliente…';
    case 'recibido':
      return 'Monto recibido…';
    case 'enviando':
      return 'Registrando la venta…';
    default:
      return 'Escribe el producto…';
  }
}
