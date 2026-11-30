/** Datos de prueba de caja con la forma del contrato (`docs/CAJA-API.md` del backend). */
export const sesionAbierta = {
  id: 's1',
  usuarioId: 'u1',
  usuarioNombre: 'Ana Pérez',
  esPrincipal: false,
  sucursalId: 'suc1',
  sucursalNombre: 'Centro',
  almacenId: 'a1',
  almacenNombre: 'Principal',
  baseInicial: '100000.00',
  estado: 'ABIERTA',
  abiertaAt: '2026-11-12T13:00:00.000Z',
  cerradaAt: null,
  cerradaPor: null,
  cerradaPorNombre: null,
  efectivoEsperado: null,
  efectivoContado: null,
  diferencia: null,
  denominaciones: null,
  observacionesApertura: 'Turno mañana',
  observacionesCierre: null,
  revisadaPor: null,
  revisadaPorNombre: null,
  revisadaAt: null,
  observacionesRevision: null,
  efectivoContadoOriginal: null,
  ajustadaPor: null,
  ajustadaPorNombre: null,
  ajustadaAt: null,
  motivoAjuste: null,
};

export const sesionCerrada = {
  ...sesionAbierta,
  id: 's9',
  estado: 'CERRADA',
  cerradaAt: '2026-11-12T22:00:00.000Z',
  cerradaPor: 'u1',
  cerradaPorNombre: 'Ana Pérez',
  efectivoEsperado: 520000,
  efectivoContado: 500000,
  diferencia: -20000,
  denominaciones: [
    { valor: 100000, cantidad: 4 },
    { valor: 50000, cantidad: 2 },
  ],
  observacionesCierre: 'Faltó un billete <de 20>',
};

const movimiento = (extra: Record<string, unknown>) => ({
  id: 'm1',
  cajaSesionId: 's1',
  tipo: 'INGRESO',
  metodoPagoId: 'cash',
  metodoPagoNombre: 'Efectivo',
  esEfectivo: true,
  monto: 10000,
  motivo: 'Cambio de la vecina',
  categoria: 'Préstamo',
  referenciaTipo: null,
  referenciaId: null,
  usuarioId: 'u1',
  anuladoAt: null,
  anuladoPor: null,
  createdAt: '2026-11-12T14:00:00.000Z',
  ...extra,
});

export const resumen = {
  sesionId: 's1',
  enVivo: true,
  generadoAt: '2026-11-12T15:00:00.000Z',
  baseInicial: 100000,
  efectivo: { cobros: 440000, ingresos: 10000, retiros: 30000, reembolsos: 0, gastos: 0, compras: 0, esperado: 520000 },
  porMetodo: [
    { metodoPagoId: 'cash', metodoPagoNombre: 'Efectivo', esEfectivo: true, cobros: 440000, cantidadCobros: 5, ingresos: 10000, retiros: 30000, reembolsos: 0, egresos: 0, neto: 420000 },
    { metodoPagoId: 'nequi', metodoPagoNombre: 'Nequi', esEfectivo: false, cobros: 80000, cantidadCobros: 1, ingresos: 0, retiros: 0, reembolsos: 0, egresos: 0, neto: 80000 },
  ],
  cobrosPorOrigen: { ventas: 430000, creditos: 20000, reparaciones: 0, separados: 70000 },
  totales: { cobros: 520000, ingresos: 10000, retiros: 30000, reembolsos: 0, gastos: 0, compras: 0 },
  conteos: { ventas: 4, pagos: 6, abonosSeparado: 2, anulaciones: 0, devoluciones: 0, movimientos: 2 },
  movimientos: [
    movimiento({}),
    movimiento({ id: 'm2', tipo: 'RETIRO', monto: 30000, motivo: 'Consignación', categoria: 'Consignación', usuarioId: 'u2' }),
    movimiento({ id: 'm3', tipo: 'REEMBOLSO', monto: 5000, motivo: 'Devolución DEV-1', categoria: null, referenciaTipo: 'DEVOLUCION', referenciaId: 'd1' }),
    movimiento({ id: 'm4', monto: 7000, motivo: 'Error de digitación', anuladoAt: '2026-11-12T14:30:00.000Z', anuladoPor: 'u1' }),
  ],
  egresos: [
    { id: 'g1', tipo: 'GASTO', concepto: 'Papelería', metodoPagoId: 'cash', metodoPagoNombre: 'Efectivo', esEfectivo: true, monto: 15000, createdAt: '2026-11-12T16:00:00.000Z' },
  ],
};

export const metodosPago = [
  { id: 'cash', nombre: 'Efectivo', codigo: 'efectivo', estado: 'activo', esEfectivo: true },
  { id: 'nequi', nombre: 'Nequi', codigo: 'nequi', estado: 'activo', esEfectivo: false },
  { id: 'cred', nombre: 'Crédito', codigo: 'credito', estado: 'activo', esEfectivo: false },
  { id: 'sep', nombre: 'Separado', codigo: 'separado', estado: 'activo', esEfectivo: false },
  { id: 'old', nombre: 'Cheque', codigo: 'cheque', estado: 'inactivo', esEfectivo: false },
];

export const CAJA_TODOS = ['caja:ver', 'caja:abrir', 'caja:cerrar', 'caja:movimientos', 'caja:aprobar'];

/** Sesión cerrada que un supervisor ajustó (contado original 500.000 → 520.000). */
export const sesionAjustada = {
  ...sesionCerrada,
  efectivoContado: 520000,
  diferencia: 0,
  denominaciones: null,
  efectivoContadoOriginal: 500000,
  ajustadaPor: 'sup1',
  ajustadaPorNombre: 'Sofía Supervisora',
  ajustadaAt: '2026-11-13T15:00:00.000Z',
  motivoAjuste: 'El cajero digitó mal el total',
};

export const categoriasIngreso = [
  { id: 'ci1', tipo: 'INGRESO', nombre: 'Préstamo', activo: true, orden: 1 },
  { id: 'ci2', tipo: 'INGRESO', nombre: 'Inactiva', activo: false, orden: 2 },
];

/** Con `registraComo`: GASTO/COMPRA se guardan en Finanzas; `null` es un retiro simple. */
export const categoriasRetiro = [
  { id: 'cr1', tipo: 'RETIRO', nombre: 'Pago de servicios', activo: true, orden: 1, registraComo: 'GASTO' },
  { id: 'cr2', tipo: 'RETIRO', nombre: 'Consignación', activo: true, orden: 2, registraComo: null },
  { id: 'cr3', tipo: 'RETIRO', nombre: 'Pago a proveedor', activo: true, orden: 3, registraComo: 'COMPRA' },
];

/** Cajas abiertas de la empresa (`GET caja/sesiones/abiertas`): la principal primero e incluye la propia. */
export const cajasAbiertas = [
  { id: 'p1', usuarioId: 'adm', usuarioNombre: 'Carlos Admin', esPrincipal: true, sucursalNombre: 'Centro', almacenNombre: 'Bodega', abiertaAt: '2026-11-12T12:00:00.000Z' },
  { id: 's1', usuarioId: 'u1', usuarioNombre: 'Ana Pérez', esPrincipal: false, sucursalNombre: 'Centro', almacenNombre: 'Principal', abiertaAt: '2026-11-12T13:00:00.000Z' },
  { id: 's2', usuarioId: 'u2', usuarioNombre: 'Luis Gómez', esPrincipal: false, sucursalNombre: null, almacenNombre: null, abiertaAt: '2026-11-12T13:30:00.000Z' },
];

/** Movimientos de una entrega entre cajas (`referenciaTipo: TRASPASO`), ambos del usuario u1. */
export const movimientosTraspaso = [
  movimiento({ id: 't1', tipo: 'RETIRO', monto: 200000, motivo: 'Entrega a la caja de Carlos Admin', categoria: 'Entrega entre cajas', referenciaTipo: 'TRASPASO', referenciaId: 'p1' }),
  movimiento({ id: 't2', tipo: 'INGRESO', monto: 50000, motivo: 'Recibido de la caja de Luis Gómez · Sencillo', categoria: 'Entrega entre cajas', referenciaTipo: 'TRASPASO', referenciaId: 's2' }),
];
