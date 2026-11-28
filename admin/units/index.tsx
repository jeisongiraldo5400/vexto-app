import { useUnidadesMedidaQuery } from '@/admin/units/hooks/use-unidades-medida-query';
import { EmptyState, ListCard } from '@/components/ui/design';
import { ActionButton, useThemeColors } from '@/components/ui/kit';
import { Spacing } from '@/constants/theme';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Unidades de medida de la empresa (kg, unidad, litro…). */
export default function UnidadesScreen() {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const { data, isLoading, isError, error, refetch } = useUnidadesMedidaQuery();
  const rows = data ?? [];
  const errMsg = isError ? (error instanceof Error ? error.message : 'No pudimos cargar las unidades.') : null;

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: c.background }}>
        <ActivityIndicator size="large" color={c.tint} />
        <Text style={{ color: c.textSecondary, fontSize: 15 }}>Cargando unidades…</Text>
      </View>
    );
  }

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: c.background }}
      contentInsetAdjustmentBehavior="automatic"
      data={rows}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: Spacing.lg, paddingBottom: insets.bottom + 110, gap: Spacing.sm + 2 }}
      ListHeaderComponent={
        errMsg ? (
          <View style={{ gap: Spacing.sm, marginBottom: Spacing.sm }}>
            <Text style={{ color: c.error, fontSize: 15 }}>{errMsg}</Text>
            <ActionButton label="Reintentar" onPress={() => void refetch()} />
          </View>
        ) : rows.length > 0 ? (
          <Text style={{ color: c.textSecondary, fontSize: 13, fontWeight: '600' }}>
            {`${rows.length} unidad${rows.length === 1 ? '' : 'es'}`}
          </Text>
        ) : undefined
      }
      renderItem={({ item }) => {
        const activa = item.estado === 'activo';
        return (
          <ListCard
            icon="straighten"
            tone={activa ? 'brand' : 'neutral'}
            title={item.nombre}
            subtitle={`Abreviatura: ${item.abreviatura}`}
            badge={activa ? 'Activa' : 'Inactiva'}
            badgeTone={activa ? 'success' : 'neutral'}
          />
        );
      }}
      ListEmptyComponent={
        !errMsg ? <EmptyState icon="straighten" title="No hay unidades registradas." /> : undefined
      }
    />
  );
}
