import { useThemeColors } from '@/components/ui/kit';
import { Radius, Spacing } from '@/constants/theme';
import type { Almacen } from '@/core/types';
import { MaterialIcons } from '@expo/vector-icons';
import { Pressable, ScrollView, Text, View } from 'react-native';

/** Almacén del stock: chips desplazables si hay varios, etiqueta si hay uno. */
export function AlmacenChips({
  almacenes,
  value,
  onChange,
}: {
  almacenes: Almacen[];
  value: string | null;
  onChange: (id: string) => void;
}) {
  const c = useThemeColors();
  if (almacenes.length === 0) return null;
  if (almacenes.length === 1)
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <MaterialIcons name="warehouse" size={16} color={c.textSecondary} />
        <Text style={{ color: c.textSecondary, fontSize: 13 }}>
          {'Almacén: '}
          <Text style={{ color: c.text, fontWeight: '700' }}>{almacenes[0].nombre}</Text>
        </Text>
      </View>
    );
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ gap: Spacing.sm, paddingVertical: 2 }}>
      {almacenes.map((a) => {
        const active = a.id === value;
        return (
          <Pressable
            key={a.id}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(a.id)}
            style={{
              minHeight: 36,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 12,
              borderRadius: Radius.pill,
              borderWidth: 1,
              borderColor: active ? c.tint : c.cardBorder,
              backgroundColor: active ? c.tintMuted : c.card,
            }}>
            <MaterialIcons name="warehouse" size={15} color={active ? c.tint : c.textSecondary} />
            <Text style={{ color: active ? c.tint : c.text, fontWeight: active ? '700' : '500', fontSize: 14 }}>
              {a.nombre}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
