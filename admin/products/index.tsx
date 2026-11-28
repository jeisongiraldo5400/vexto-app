import type { ProductoCatalogo } from '@/admin/products/adapters/products.adapter';
import { AlmacenChips } from '@/admin/products/components/almacen-chips';
import { CatalogNotice } from '@/admin/products/components/catalog-notice';
import { ProductCatalogList } from '@/admin/products/components/product-catalog-list';
import { ProductDetailModal } from '@/admin/products/components/product-detail-modal';
import { ProductSearchBar } from '@/admin/products/components/product-search-bar';
import { useCatalogoProductosQuery } from '@/admin/products/hooks/use-catalogo-productos-query';
import { useProductoScanner } from '@/admin/products/hooks/use-producto-scanner';
import { MIN_PARECIDOS, useProductosParecidosQuery } from '@/admin/products/hooks/use-productos-parecidos-query';
import { useStockAlmacenQuery } from '@/admin/products/hooks/use-stock-almacen-query';
import { BarcodeScannerModal } from '@/admin/sales/components/barcode-scanner-modal';
import { useAlmacenesQuery } from '@/admin/sales/hooks/use-almacenes-query';
import { ActionButton, useThemeColors } from '@/components/ui/kit';
import { Spacing } from '@/constants/theme';
import type { Almacen } from '@/core/types';
import { getAlmacenPredeterminado } from '@/core/utils/almacen';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

const plural = (n: number) => `${n} producto${n === 1 ? '' : 's'}`;

/** Catálogo: búsqueda por nombre, código o código de barras, escáner y stock por almacén. */
export default function ProductosScreen() {
  const c = useThemeColors();
  const queryClient = useQueryClient();
  const bottomSpace = useTabBarSpace();

  const [q, setQ] = useState('');
  const debounced = useDebouncedValue(q, 300);
  const busqueda = debounced.trim();
  const [refreshing, setRefreshing] = useState(false);
  const [detalle, setDetalle] = useState<ProductoCatalogo | null>(null);
  const [codigoSinCoincidencia, setCodigoSinCoincidencia] = useState<string | null>(null);

  const catalogo = useCatalogoProductosQuery(busqueda);
  const sinCoincidencias = !!busqueda && catalogo.isSuccess && catalogo.productos.length === 0;
  const parecidos = useProductosParecidosQuery(busqueda, sinCoincidencias);
  const usarParecidos = sinCoincidencias && busqueda.length >= MIN_PARECIDOS && (parecidos.data?.length ?? 0) > 0;

  const almacenesQ = useAlmacenesQuery();
  const almacenes: Almacen[] = useMemo(() => (almacenesQ.data ?? []).filter((a) => a.activo), [almacenesQ.data]);
  const [almacenId, setAlmacenId] = useState<string | null>(null);
  useEffect(() => {
    if (!almacenId && almacenes.length > 0) {
      const predeterminado = getAlmacenPredeterminado(almacenes);
      if (predeterminado) {
        // Elige el almacén predeterminado una sola vez, cuando llegan los almacenes.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setAlmacenId(predeterminado.id);
      }
    }
  }, [almacenes, almacenId]);
  const almacen = almacenes.find((a) => a.id === almacenId);

  const stockQ = useStockAlmacenQuery(almacenId);
  // Sin datos de stock no se muestra nada (antes, si fallaba, todo salía "Sin stock").
  const stockMap = almacenId && stockQ.data ? stockQ.data : undefined;
  const stockNota = !almacenId
    ? almacenesQ.isError
      ? 'No pudimos cargar los almacenes, por eso no se muestra el stock.'
      : 'Selecciona un almacén para ver el stock.'
    : stockQ.isError
      ? 'No pudimos cargar el stock de este almacén.'
      : 'Cargando stock…';

  const scanner = useProductoScanner({
    onFound: (p) => {
      setCodigoSinCoincidencia(null);
      setDetalle(p);
    },
    onNotFound: (code) => {
      setCodigoSinCoincidencia(code);
      setQ(code);
    },
  });

  const onChangeQ = useCallback((v: string) => {
    setQ(v);
    setCodigoSinCoincidencia(null);
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['productos'] }),
        almacenId ? queryClient.invalidateQueries({ queryKey: ['stock', 'almacen', almacenId] }) : null,
        almacenesQ.isError ? almacenesQ.refetch() : null,
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [queryClient, almacenId, almacenesQ]);

  const onEndReached = useCallback(() => {
    if (catalogo.hasNextPage && !catalogo.isFetchingNextPage && !usarParecidos) void catalogo.fetchNextPage();
  }, [catalogo, usarParecidos]);

  const rows = usarParecidos ? (parecidos.data ?? []) : catalogo.productos;
  const cargando = catalogo.isLoading || (sinCoincidencias && parecidos.isLoading && busqueda.length >= MIN_PARECIDOS);
  const errMsg = catalogo.isError
    ? catalogo.error instanceof Error
      ? catalogo.error.message
      : 'No pudimos cargar los productos.'
    : null;

  const header = (
    <View style={{ gap: Spacing.sm, paddingBottom: 4 }}>
      {codigoSinCoincidencia ? (
        <CatalogNotice icon="qr-code-scanner" tone="warning">
          {`Ningún producto tiene el código de barras ${codigoSinCoincidencia}. Mostramos coincidencias por nombre o código.`}
        </CatalogNotice>
      ) : null}
      {usarParecidos ? (
        <CatalogNotice icon="auto-fix-high" tone="info">
          {`Sin coincidencias exactas para "${busqueda}". Estos son los más parecidos.`}
        </CatalogNotice>
      ) : null}
      {almacenesQ.isError ? (
        <CatalogNotice icon="warning-amber" tone="warning" actionLabel="Reintentar" onAction={() => void almacenesQ.refetch()}>
          No pudimos cargar los almacenes; el stock no se muestra.
        </CatalogNotice>
      ) : null}
      {almacenId && stockQ.isError ? (
        <CatalogNotice icon="warning-amber" tone="warning" actionLabel="Reintentar" onAction={() => void stockQ.refetch()}>
          No pudimos cargar el stock de este almacén.
        </CatalogNotice>
      ) : null}
      {!cargando && !errMsg ? (
        <Text style={{ color: c.textSecondary, fontSize: 13, fontWeight: '600' }}>
          {usarParecidos
            ? plural(rows.length)
            : busqueda
              ? `${plural(catalogo.total)} para "${busqueda}"`
              : plural(catalogo.total)}
          {!almacenId && !almacenesQ.isLoading && !almacenesQ.isError ? '  ·  Selecciona un almacén para ver stock' : ''}
        </Text>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <View style={{ paddingHorizontal: Spacing.lg, paddingTop: Spacing.md, gap: Spacing.md }}>
        <ProductSearchBar value={q} onChange={onChangeQ} onScan={scanner.openScanner} />
        <AlmacenChips almacenes={almacenes} value={almacenId} onChange={setAlmacenId} />
      </View>

      {cargando ? <ActivityIndicator style={{ marginVertical: 24 }} color={c.tint} /> : null}
      {errMsg ? (
        <View style={{ padding: Spacing.lg, gap: Spacing.sm }}>
          <CatalogNotice icon="error-outline" tone="error">
            {errMsg}
          </CatalogNotice>
          <ActionButton label="Reintentar" onPress={() => void catalogo.refetch()} />
        </View>
      ) : null}

      {!cargando && !errMsg ? (
        <ProductCatalogList
          data={rows}
          stockMap={stockMap}
          onSelect={setDetalle}
          header={header}
          empty={
            busqueda
              ? {
                  icon: 'search-off',
                  title: 'No hay resultados.',
                  subtitle: 'Prueba con otro nombre, el código o escanea el código de barras.',
                }
              : { icon: 'inventory-2', title: 'No hay resultados.', subtitle: 'Aún no hay productos activos en el catálogo.' }
          }
          bottomSpace={bottomSpace}
          refreshing={refreshing}
          onRefresh={onRefresh}
          onEndReached={onEndReached}
          loadingMore={catalogo.isFetchingNextPage}
        />
      ) : null}

      <BarcodeScannerModal
        visible={scanner.open}
        tint={c.tint}
        feedback={scanner.feedback}
        onClose={scanner.close}
        onClearFeedback={scanner.clearFeedback}
        onCode={(code) => void scanner.onCode(code)}
      />
      <ProductDetailModal
        producto={detalle}
        almacenNombre={almacen?.nombre}
        disponible={detalle && stockMap ? (stockMap[detalle.id] ?? 0) : undefined}
        stockNota={stockNota}
        onClose={() => setDetalle(null)}
      />
    </View>
  );
}
