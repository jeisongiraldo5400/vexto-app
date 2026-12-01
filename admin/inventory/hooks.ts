import { useSessionQueryEnabled } from "@/admin/auth/hooks/use-session-query-enabled";
import { useAuthStore } from "@/admin/auth/store/auth-store";
import { fetchProductoByCodigoBarras } from "@/admin/products/adapters/products.adapter";
import { useAlmacenesQuery } from "@/admin/sales/hooks/use-almacenes-query";
import { canAccess } from "@/core/permissions";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect } from "react";

import {
  INVENTARIO_MODULO,
  PERMISO_CREAR,
  PERMISO_EDITAR,
  PERMISO_VER,
  buscarProductos,
  claveStock,
  fetchMovimientos,
  fetchStockAlmacenPagina,
  fetchStockBajo,
  fetchStockDeProductos,
  fetchStockProducto,
  registrarMovimiento,
  type MovimientoPayload,
  type MovimientosFiltros,
  type ProductoCoincidencia,
  type TipoRegistro,
} from "./adapters";
import { useInventarioStore } from "./store";

/** Mínimo de letras para la búsqueda tolerante. */
export const MIN_BUSQUEDA = 2;

/** Qué puede hacer el usuario en inventario según los permisos del backend. */
export function useInventarioPermisos() {
  const user = useAuthStore((s) => s.user);
  const crear = canAccess(user, INVENTARIO_MODULO, PERMISO_CREAR);
  const editar = canAccess(user, INVENTARIO_MODULO, PERMISO_EDITAR);
  // Las entradas de mercancía tienen su propio flujo (proveedor, factura, varios productos).
  const tipos: TipoRegistro[] = [
    ...(crear ? (["salida"] as const) : []),
    ...(editar ? (["ajuste", "transferencia"] as const) : []),
  ];
  return {
    ver: canAccess(user, INVENTARIO_MODULO, PERMISO_VER),
    // La búsqueda tolerante y el código de barras exigen `productos:ver`.
    buscarProductos: canAccess(user, INVENTARIO_MODULO, "productos:ver"),
    registrar: tipos.length > 0,
    tipos,
    /** Nueva entrada de mercancía (`POST /entradas-inventario`). */
    entradas: crear,
  };
}

/** Almacenes activos y el elegido (recuerda el último por empresa). */
export function useAlmacenInventario() {
  const empresaId = useAuthStore((s) => s.empresaId) ?? "";
  const q = useAlmacenesQuery();
  const cargar = useInventarioStore((s) => s.cargar);
  const cargada = useInventarioStore((s) => !!s.cargadas[empresaId]);
  const guardado = useInventarioStore((s) => s.almacenPorEmpresa[empresaId]);
  const elegirEnStore = useInventarioStore((s) => s.elegir);

  useEffect(() => {
    if (empresaId) void cargar(empresaId);
  }, [cargar, empresaId]);

  const almacenes = (q.data ?? []).filter((a) => a.activo !== false);
  const almacenId = !cargada
    ? null
    : almacenes.some((a) => a.id === guardado)
      ? guardado!
      : (almacenes[0]?.id ?? null);
  return {
    query: q,
    almacenes,
    almacenId,
    almacen: almacenes.find((a) => a.id === almacenId) ?? null,
    elegir: (id: string) => elegirEnStore(empresaId, id),
  };
}

const stockKey = (empresaId: string | null, ...rest: unknown[]) =>
  ["stock", "inventario", empresaId, ...rest] as const;

/** Stock bajo de toda la empresa (para resaltar y filtrar). */
export function useStockBajoQuery() {
  const empresaId = useAuthStore((s) => s.empresaId);
  const enabled = useSessionQueryEnabled();
  const { ver } = useInventarioPermisos();
  return useQuery({
    queryKey: stockKey(empresaId, "bajo"),
    queryFn: fetchStockBajo,
    enabled: enabled && ver,
    staleTime: 30_000,
  });
}

/**
 * Stock del almacén. Sin texto: listado paginado del almacén. Con texto y permiso
 * de productos: búsqueda tolerante + stock de esos productos (incluye los que no
 * tienen registro, en 0). Sin ese permiso: filtro `busqueda` del propio stock.
 */
export function useStockInventarioQuery(
  almacenId: string | null,
  busqueda: string,
  pagina: number,
) {
  const empresaId = useAuthStore((s) => s.empresaId);
  const enabled = useSessionQueryEnabled();
  const permisos = useInventarioPermisos();
  const bajo = useStockBajoQuery();
  const texto = busqueda.trim();
  const tolerante = permisos.buscarProductos && texto.length >= MIN_BUSQUEDA;
  const bajos = new Set(
    (bajo.data ?? []).map((s) => claveStock(s.productoId, s.almacenId)),
  );
  return useQuery({
    queryKey: stockKey(empresaId, "almacen", almacenId, {
      texto: texto.length >= MIN_BUSQUEDA ? texto : "",
      tolerante,
      pagina: tolerante ? 1 : pagina,
      bajos: [...bajos].sort().join(","),
    }),
    queryFn: async () => {
      if (tolerante) {
        const productos = await buscarProductos(texto);
        const items = await fetchStockDeProductos(almacenId!, productos, bajos);
        return { items, total: items.length };
      }
      const r = await fetchStockAlmacenPagina(
        almacenId!,
        texto.length >= MIN_BUSQUEDA ? texto : "",
        pagina,
      );
      return {
        ...r,
        items: r.items.map((i) => ({
          ...i,
          bajo: i.bajo || bajos.has(claveStock(i.productoId, i.almacenId)),
        })),
      };
    },
    enabled: enabled && permisos.ver && !!almacenId && !bajo.isLoading,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });
}

/** Coincidencias de producto para elegir en el formulario de movimiento. */
export function useBuscarProductosQuery(texto: string) {
  const empresaId = useAuthStore((s) => s.empresaId);
  const enabled = useSessionQueryEnabled();
  const { buscarProductos: permitido } = useInventarioPermisos();
  const t = texto.trim();
  return useQuery({
    queryKey: ["productos", "buscar", empresaId, t],
    queryFn: () => buscarProductos(t),
    enabled: enabled && permitido && t.length >= MIN_BUSQUEDA,
    staleTime: 30_000,
  });
}

/** Stock actual del producto elegido en el almacén elegido. */
export function useStockProductoInventarioQuery(
  almacenId: string | null,
  producto: ProductoCoincidencia | null,
) {
  const empresaId = useAuthStore((s) => s.empresaId);
  const enabled = useSessionQueryEnabled();
  return useQuery({
    queryKey: stockKey(empresaId, "producto", producto?.id, almacenId),
    queryFn: () => fetchStockProducto(almacenId!, producto!),
    enabled: enabled && !!almacenId && !!producto,
    staleTime: 0,
  });
}

/** Producto por código de barras (`GET /productos/codigo-barras/:codigo`). */
export function useResolverCodigoMutation() {
  return useMutation({
    mutationFn: async (codigo: string): Promise<ProductoCoincidencia> => {
      const p = await fetchProductoByCodigoBarras(codigo.trim());
      return {
        id: p.id,
        nombre: p.nombre,
        codigo: p.codigo ?? null,
        codigoBarras: p.codigoBarras ?? null,
      };
    },
  });
}

/** Registra el movimiento y refresca stock (inventario y POS) e historial. */
export function useRegistrarMovimientoMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: MovimientoPayload) => registrarMovimiento(p),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["stock"] });
      void qc.invalidateQueries({ queryKey: ["movimientos"] });
    },
  });
}

export function useMovimientosQuery(f: MovimientosFiltros, pagina: number) {
  const empresaId = useAuthStore((s) => s.empresaId);
  const enabled = useSessionQueryEnabled();
  const { ver } = useInventarioPermisos();
  return useQuery({
    queryKey: ["movimientos", empresaId, f, pagina],
    queryFn: () => fetchMovimientos(f, pagina),
    enabled: enabled && ver && !!f.almacenId,
    placeholderData: keepPreviousData,
  });
}
