import { useAuthStore } from "@/admin/auth/store/auth-store";
import {
  ActionButton,
  Chips,
  Line,
  Pager,
  QueryState,
  Screen,
  Title,
} from "@/components/ui/kit";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";

import {
  MOVIMIENTOS_PAGE_SIZE,
  TIPO_FILTROS,
  type ProductoCoincidencia,
  type TipoMovimiento,
} from "./adapters";
import { AlmacenSelector } from "./components/almacen-selector";
import { MovimientoCard } from "./components/movimiento-card";
import { ProductoPicker } from "./components/producto-picker";
import {
  useAlmacenInventario,
  useInventarioPermisos,
  useMovimientosQuery,
} from "./hooks";

/** Historial de movimientos por almacén, con filtro de tipo y producto. */
export function InventarioHistorialScreen() {
  const params = useLocalSearchParams<{ productoId?: string; nombre?: string }>();
  const usuarioId = useAuthStore((s) => s.user?.id ?? null);
  const permisos = useInventarioPermisos();
  const alm = useAlmacenInventario();
  const [tipo, setTipo] = useState<"" | TipoMovimiento>("");
  const [pagina, setPagina] = useState(1);
  const [producto, setProducto] = useState<ProductoCoincidencia | null>(
    params.productoId
      ? { id: params.productoId, nombre: params.nombre ?? "Producto", codigo: null, codigoBarras: null }
      : null,
  );
  const [filtrarProducto, setFiltrarProducto] = useState(!!params.productoId);
  const q = useMovimientosQuery(
    { almacenId: alm.almacenId, productoId: producto?.id ?? null, tipo },
    pagina,
  );

  if (!permisos.ver)
    return (
      <Screen>
        <Title>Historial de movimientos</Title>
        <Line tone="secondary">
          No tienes permiso para ver el inventario (inventario:ver).
        </Line>
      </Screen>
    );

  const items = q.data?.movimientos ?? [];
  const total = q.data?.total ?? 0;

  return (
    <Screen>
      <Title subtitle="Entradas, salidas, ajustes, ventas y traslados.">
        Historial de movimientos
      </Title>
      <AlmacenSelector
        almacenes={alm.almacenes}
        value={alm.almacenId}
        onChange={(id) => {
          alm.elegir(id);
          setPagina(1);
        }}
        isLoading={alm.query.isLoading}
        error={alm.query.error}
        onRetry={() => void alm.query.refetch()}
      />
      <Chips
        options={TIPO_FILTROS}
        value={tipo}
        onChange={(v) => {
          setTipo(v);
          setPagina(1);
        }}
      />
      {filtrarProducto ? (
        <>
          <ProductoPicker
            value={producto}
            onChange={(p) => {
              setProducto(p);
              setPagina(1);
            }}
          />
          <ActionButton
            label="Ver todos los productos"
            onPress={() => {
              setProducto(null);
              setFiltrarProducto(false);
              setPagina(1);
            }}
          />
        </>
      ) : permisos.buscarProductos ? (
        <ActionButton label="Filtrar por producto" onPress={() => setFiltrarProducto(true)} />
      ) : null}
      {alm.almacen ? (
        <Line tone="secondary">
          Los traslados aparecen en el almacén de origen.
        </Line>
      ) : null}
      <QueryState
        isLoading={q.isLoading}
        error={q.error}
        onRetry={() => void q.refetch()}
        empty={!q.isLoading && !!alm.almacenId && items.length === 0 && "No hay movimientos."}
      />
      {items.map((m) => (
        <MovimientoCard key={m.id} m={m} usuarioActualId={usuarioId} />
      ))}
      {total > MOVIMIENTOS_PAGE_SIZE ? (
        <Pager page={pagina} pageSize={MOVIMIENTOS_PAGE_SIZE} total={total} onChange={setPagina} />
      ) : null}
    </Screen>
  );
}
