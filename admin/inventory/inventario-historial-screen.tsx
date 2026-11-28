import { useAuthStore } from "@/admin/auth/store/auth-store";
import {
  ActionButton,
  Chips,
  Line,
  Pager,
  QueryState,
  Screen,
  Title,
  useThemeColors,
} from "@/components/ui/kit";
import { EmptyState } from "@/components/ui/design";
import { MaterialIcons } from "@expo/vector-icons";
import { Text, View } from "react-native";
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
  const c = useThemeColors();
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
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <MaterialIcons name="info-outline" size={15} color={c.textMuted} />
          <Text style={{ color: c.textMuted, fontSize: 12 }}>
            Los traslados aparecen en el almacén de origen.
          </Text>
        </View>
      ) : null}
      <QueryState isLoading={q.isLoading} error={q.error} onRetry={() => void q.refetch()} />
      {!q.isLoading && !q.error && !!alm.almacenId && items.length === 0 ? (
        <EmptyState
          icon="history"
          title="No hay movimientos."
          subtitle="Cambia el filtro o registra una entrada, salida o ajuste."
        />
      ) : null}
      {!q.isLoading && total > 0 ? (
        <Text style={{ color: c.textSecondary, fontSize: 13, fontWeight: "600" }}>
          {`${total} movimiento${total === 1 ? "" : "s"}`}
        </Text>
      ) : null}
      {items.map((m) => (
        <MovimientoCard key={m.id} m={m} usuarioActualId={usuarioId} />
      ))}
      {total > MOVIMIENTOS_PAGE_SIZE ? (
        <Pager page={pagina} pageSize={MOVIMIENTOS_PAGE_SIZE} total={total} onChange={setPagina} />
      ) : null}
    </Screen>
  );
}
