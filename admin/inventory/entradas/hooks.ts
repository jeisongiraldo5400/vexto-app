import { useSessionQueryEnabled } from "@/admin/auth/hooks/use-session-query-enabled";
import { useAuthStore } from "@/admin/auth/store/auth-store";
import { metodosCuotaInicial } from "@/admin/sales/constants/metodos-pago";
import { useMetodosPagoQuery } from "@/admin/sales/hooks/use-metodos-pago-query";
import { canAccess } from "@/core/permissions";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { INVENTARIO_MODULO, PERMISO_CREAR, PERMISO_VER } from "../adapters";
import {
  PERMISO_ANULAR,
  PERMISO_COMPRAS,
  PERMISO_COSTOS,
  PERMISO_PROVEEDORES,
  anularEntrada,
  crearEntrada,
  fetchCostoProducto,
  fetchEntrada,
  fetchEntradas,
  fetchProveedores,
  type CrearEntradaPayload,
  type EntradasFiltros,
} from "./adapters";

/** Qué puede hacer el usuario con las entradas de mercancía. */
export function useEntradasPermisos() {
  const user = useAuthStore((s) => s.user);
  return {
    ver: canAccess(user, INVENTARIO_MODULO, PERMISO_VER),
    crear: canAccess(user, INVENTARIO_MODULO, PERMISO_CREAR),
    anular: canAccess(user, INVENTARIO_MODULO, PERMISO_ANULAR),
    // El backend solo mira el permiso (no la licencia) para mostrar costos.
    costos: canAccess(user, "core", PERMISO_COSTOS),
    compras: canAccess(user, "finanzas", PERMISO_COMPRAS),
    proveedores: canAccess(user, INVENTARIO_MODULO, PERMISO_PROVEEDORES),
    buscarProductos: canAccess(user, INVENTARIO_MODULO, "productos:ver"),
  };
}

const entradasKey = (empresaId: string | null, ...rest: unknown[]) =>
  ["entradas-inventario", empresaId, ...rest] as const;

export function useEntradasQuery(f: EntradasFiltros, pagina: number) {
  const empresaId = useAuthStore((s) => s.empresaId);
  const enabled = useSessionQueryEnabled();
  const { ver } = useEntradasPermisos();
  return useQuery({
    queryKey: entradasKey(empresaId, "lista", f, pagina),
    queryFn: () => fetchEntradas(f, pagina),
    enabled: enabled && ver,
    placeholderData: keepPreviousData,
  });
}

export function useEntradaQuery(id: string | undefined) {
  const empresaId = useAuthStore((s) => s.empresaId);
  const enabled = useSessionQueryEnabled();
  return useQuery({
    queryKey: entradasKey(empresaId, "detalle", id),
    queryFn: () => fetchEntrada(id!),
    enabled: enabled && !!id,
  });
}

export function useProveedoresQuery(active: boolean) {
  const empresaId = useAuthStore((s) => s.empresaId);
  const enabled = useSessionQueryEnabled();
  return useQuery({
    queryKey: ["proveedores", empresaId, "activos"],
    queryFn: fetchProveedores,
    enabled: enabled && active,
    staleTime: 60_000,
  });
}

/** Métodos con los que se puede pagar la compra (sin crédito propio ni separado). */
export function useMetodosCompra(active: boolean) {
  const q = useMetodosPagoQuery(active);
  return { query: q, metodos: metodosCuotaInicial(q.data ?? []) };
}

/** Precio de compra del producto para precargar el costo de la línea. */
export function useCostoProductoFetcher() {
  const qc = useQueryClient();
  const empresaId = useAuthStore((s) => s.empresaId);
  return (productoId: string) =>
    qc.fetchQuery({
      queryKey: ["productos", "costo", empresaId, productoId],
      queryFn: () => fetchCostoProducto(productoId),
      staleTime: 30_000,
    });
}

/** Tras registrar o anular: refresca entradas, stock (inventario y POS) e historial. */
function useInvalidarInventario() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: ["entradas-inventario"] });
    void qc.invalidateQueries({ queryKey: ["stock"] });
    void qc.invalidateQueries({ queryKey: ["movimientos"] });
    void qc.invalidateQueries({ queryKey: ["productos"] });
  };
}

export function useCrearEntradaMutation() {
  const invalidar = useInvalidarInventario();
  return useMutation({
    mutationFn: (p: CrearEntradaPayload) => crearEntrada(p),
    onSuccess: invalidar,
  });
}

export function useAnularEntradaMutation(id: string) {
  const invalidar = useInvalidarInventario();
  return useMutation({
    mutationFn: (motivo: string) => anularEntrada(id, motivo),
    onSuccess: invalidar,
  });
}
