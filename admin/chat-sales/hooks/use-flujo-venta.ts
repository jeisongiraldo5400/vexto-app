import {
  reducir,
  type ContextoChat,
  type Efecto,
  type Evento,
  type ProductoChat,
} from '@/admin/chat-sales/flujo/flujo-venta';
import { useChatStore } from '@/admin/chat-sales/store/chat-store';
import { fetchClientesBusqueda } from '@/admin/sales/adapters/clientes.adapter';
import { fetchStockProductoAlmacen } from '@/admin/sales/adapters/sales.adapter';
import {
  esCreditoInterno,
  esMetodoEfectivo,
} from '@/admin/sales/constants/metodos-pago';
import { useAlmacenesQuery } from '@/admin/sales/hooks/use-almacenes-query';
import { useCreateVentaMutation } from '@/admin/sales/hooks/use-create-venta-mutation';
import { useMetodosPagoQuery } from '@/admin/sales/hooks/use-metodos-pago-query';
import { handleCajaNoAbierta } from '@/core/caja/caja-guard';
import { ApiError, apiFetch } from '@/core/http/api';
import { invalidateAfterVenta } from '@/core/query/invalidate-after-venta';
import * as Haptics from 'expo-haptics';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo } from 'react';

const RESULTADOS = 8;

/** Búsqueda por parecido: ignora tildes, acepta partes de palabra y errores de escritura. */
async function buscarProductos(texto: string): Promise<ProductoChat[]> {
  const q = new URLSearchParams({ q: texto, limite: String(RESULTADOS) });
  const lista = await apiFetch<{ id: string; nombre: string; codigo: string | null; precioVenta: number }[]>(
    `/productos/buscar?${q.toString()}`,
  );
  return (Array.isArray(lista) ? lista : []).map((p) => ({
    id: p.id,
    nombre: p.nombre,
    codigo: p.codigo ?? undefined,
    precio: Number(p.precioVenta) || 0,
  }));
}

async function stockDisponible(productoId: string, almacenId: string): Promise<number> {
  try {
    const s = await fetchStockProductoAlmacen(productoId, almacenId);
    return Math.max(0, Number(s.cantidadDisponible ?? s.cantidad ?? 0));
  } catch (e) {
    // Sin registro de stock en ese almacén: no hay unidades.
    if (e instanceof ApiError && e.status === 404) return 0;
    throw e;
  }
}

function mensajeDeError(e: unknown, porDefecto: string): string {
  return e instanceof ApiError && e.message ? e.message : porDefecto;
}

/**
 * Conecta la máquina de la venta guiada con la API: aplica los eventos, guarda el estado en la
 * tienda y ejecuta los efectos (búsquedas, stock y la venta) devolviendo su resultado como evento.
 */
export function useFlujoVenta() {
  const queryClient = useQueryClient();
  const estado = useChatStore((s) => s.estado);
  const ocupado = useChatStore((s) => s.ocupado);
  const almacenesQuery = useAlmacenesQuery();
  const metodosQuery = useMetodosPagoQuery();
  const crearVenta = useCreateVentaMutation();

  const ctx: ContextoChat | null = useMemo(() => {
    if (!almacenesQuery.data || !metodosQuery.data) return null;
    return {
      almacenes: almacenesQuery.data
        .filter((a) => a.activo !== false)
        .map((a) => ({ id: a.id, nombre: a.nombre })),
      // Venta de contado: sin crédito propio ni separado (tienen su propio flujo).
      metodos: metodosQuery.data
        .filter((m) => m.estado !== 'inactivo' && !esCreditoInterno(m.codigo) && m.codigo !== 'separado')
        .map((m) => ({ id: m.id, nombre: m.nombre, esEfectivo: esMetodoEfectivo(m) })),
    };
  }, [almacenesQuery.data, metodosQuery.data]);

  const ejecutar = useCallback(
    async (efecto: Efecto, aplicar: (ev: Evento) => void) => {
      try {
        switch (efecto.tipo) {
          case 'buscar_productos':
            aplicar({ tipo: 'productos', lista: await buscarProductos(efecto.texto) });
            break;
          case 'cargar_stock':
            aplicar({
              tipo: 'stock',
              productoId: efecto.productoId,
              disponible: await stockDisponible(efecto.productoId, efecto.almacenId),
            });
            break;
          case 'buscar_clientes': {
            const res = await fetchClientesBusqueda(efecto.texto, 1, RESULTADOS);
            aplicar({
              tipo: 'clientes',
              lista: (res.clientes ?? []).map((c) => ({
                id: c.id,
                nombre: c.razonSocial || [c.nombre, c.apellido].filter(Boolean).join(' '),
                documento: c.numeroDocumento,
              })),
            });
            break;
          }
          case 'crear_venta': {
            const venta = await crearVenta.mutateAsync(efecto.venta);
            invalidateAfterVenta(queryClient);
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            aplicar({ tipo: 'venta_ok', numeroFactura: venta.numeroFactura, total: Number(venta.total) });
            break;
          }
        }
      } catch (e) {
        if (efecto.tipo === 'crear_venta') {
          // Sin caja abierta: además del mensaje, ofrece abrirla.
          handleCajaNoAbierta(e, queryClient);
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
        aplicar({
          tipo: 'error',
          mensaje: mensajeDeError(
            e,
            efecto.tipo === 'crear_venta'
              ? 'No se pudo registrar la venta. Revisa tu conexión e inténtalo de nuevo.'
              : 'No se pudo consultar. Revisa tu conexión.',
          ),
        });
      }
    },
    [crearVenta, queryClient],
  );

  const enviar = useCallback(
    (ev: Evento) => {
      if (!ctx) return;
      const aplicar = (evento: Evento) => {
        // Se lee el estado más reciente: los efectos terminan después de otros eventos.
        const actual = useChatStore.getState().estado;
        const r = reducir(actual, evento, ctx);
        useChatStore.getState().setEstado(r.estado);
        if (r.efecto) {
          useChatStore.getState().setOcupado(true);
          void ejecutar(r.efecto, (resultado) => {
            useChatStore.getState().setOcupado(false);
            aplicar(resultado);
          });
        }
      };
      aplicar(ev);
    },
    [ctx, ejecutar],
  );

  // Saludo inicial cuando ya se conocen almacenes y métodos de pago.
  useEffect(() => {
    if (ctx && estado.mensajes.length === 0) enviar({ tipo: 'iniciar' });
  }, [ctx, estado.mensajes.length, enviar]);

  return {
    estado,
    enviar,
    cargando: !ctx && (almacenesQuery.isLoading || metodosQuery.isLoading),
    errorCarga: almacenesQuery.isError || metodosQuery.isError,
    ocupado,
  };
}
