import { useThemeColors } from '@/components/ui/kit';
import { Radius, Spacing, cardElevationShadow } from '@/constants/theme';
import { MaterialIcons } from '@expo/vector-icons';
import { Pressable, Text, TextInput, View } from 'react-native';

export const PLACEHOLDER_BUSQUEDA = 'Nombre, código o código de barras';

/** Buscador del catálogo con botón para limpiar y acceso directo al escáner. */
export function ProductSearchBar({
  value,
  onChange,
  onScan,
}: {
  value: string;
  onChange: (v: string) => void;
  onScan: () => void;
}) {
  const c = useThemeColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
      <View
        style={[
          cardElevationShadow(),
          {
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            minHeight: 50,
            paddingLeft: 12,
            borderRadius: Radius.md,
            borderWidth: 1,
            borderColor: c.inputBorder,
            backgroundColor: c.inputBackground,
          },
        ]}>
        <MaterialIcons name="search" size={22} color={c.textMuted} />
        <TextInput
          accessibilityLabel="Buscar producto"
          placeholder={PLACEHOLDER_BUSQUEDA}
          placeholderTextColor={c.textMuted}
          value={value}
          onChangeText={onChange}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          clearButtonMode="never"
          style={{ flex: 1, minHeight: 48, paddingHorizontal: 8, fontSize: 16, color: c.text }}
        />
        {value ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Limpiar búsqueda"
            hitSlop={8}
            onPress={() => onChange('')}
            style={{ paddingHorizontal: 10, minHeight: 48, justifyContent: 'center' }}>
            <MaterialIcons name="cancel" size={20} color={c.textMuted} />
          </Pressable>
        ) : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Escanear código de barras o QR"
        onPress={onScan}
        style={({ pressed }) => [
          cardElevationShadow(),
          {
            minHeight: 50,
            paddingHorizontal: 14,
            borderRadius: Radius.md,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            backgroundColor: c.tint,
            opacity: pressed ? 0.85 : 1,
          },
        ]}>
        <MaterialIcons name="qr-code-scanner" size={22} color={c.onPrimary} />
        <Text style={{ color: c.onPrimary, fontWeight: '700', fontSize: 15 }}>Escanear</Text>
      </Pressable>
    </View>
  );
}
