import { EmptyState, type IconName } from '@/components/ui/design';
import { useThemeColors } from '@/components/ui/kit';
import { Spacing } from '@/constants/theme';
import type { ReactElement } from 'react';
import { ActivityIndicator, FlatList, RefreshControl } from 'react-native';

import type { ProductoCatalogo } from '../adapters/products.adapter';
import { ProductRow } from './product-row';

type Props = {
  data: ProductoCatalogo[];
  /** productoId → disponible. `undefined`: no mostrar stock. */
  stockMap?: Record<string, number>;
  onSelect: (p: ProductoCatalogo) => void;
  header?: ReactElement;
  empty?: { icon: IconName; title: string; subtitle?: string } | null;
  /** Relleno inferior para no quedar bajo la barra de pestañas flotante. */
  bottomSpace: number;
  refreshing?: boolean;
  onRefresh?: () => void;
  onEndReached?: () => void;
  loadingMore?: boolean;
};

export function ProductCatalogList({
  data,
  stockMap,
  onSelect,
  header,
  empty,
  bottomSpace,
  refreshing,
  onRefresh,
  onEndReached,
  loadingMore,
}: Props) {
  const c = useThemeColors();
  return (
    <FlatList
      style={{ flex: 1 }}
      data={data}
      keyExtractor={(item) => item.id}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{
        paddingHorizontal: Spacing.lg,
        paddingTop: Spacing.sm,
        paddingBottom: bottomSpace,
        gap: Spacing.sm + 2,
      }}
      refreshControl={
        onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={c.tint} /> : undefined
      }
      onEndReachedThreshold={0.5}
      onEndReached={onEndReached}
      initialNumToRender={12}
      windowSize={9}
      renderItem={({ item }) => (
        <ProductRow
          producto={item}
          disponible={stockMap ? (stockMap[item.id] ?? 0) : undefined}
          onPress={onSelect}
        />
      )}
      ListHeaderComponent={header ?? undefined}
      ListEmptyComponent={empty ? <EmptyState icon={empty.icon} title={empty.title} subtitle={empty.subtitle} /> : undefined}
      ListFooterComponent={loadingMore ? <ActivityIndicator color={c.tint} style={{ marginVertical: 16 }} /> : undefined}
    />
  );
}
