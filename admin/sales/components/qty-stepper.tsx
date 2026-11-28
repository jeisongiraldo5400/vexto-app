import { Colors, Radius } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { MaterialIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  value: number;
  /** Se alcanzó el stock disponible: el botón + queda deshabilitado. */
  atMax: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
};

/**
 * Stepper de cantidad en forma de píldora. Con 1 unidad, el botón izquierdo pasa a ser
 * "quitar del carrito" (icono de papelera).
 */
export function QtyStepper({ value, atMax, onDecrease, onIncrease }: Props) {
  const c = Colors[useColorScheme() ?? 'light'];
  const quitar = value <= 1;
  return (
    <View style={[styles.wrap, { backgroundColor: c.card, borderColor: c.cardBorder }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={quitar ? 'Quitar del carrito' : 'Disminuir cantidad'}
        onPress={onDecrease}
        hitSlop={4}
        style={({ pressed }) => [styles.btn, { backgroundColor: pressed ? c.tintMuted : 'transparent' }]}>
        {quitar ? (
          <MaterialIcons name="delete-outline" size={20} color={c.error} />
        ) : (
          <Text style={[styles.btnText, { color: c.tint }]}>−</Text>
        )}
      </Pressable>
      <Text style={[styles.value, { color: c.text }]} accessibilityLabel={`Cantidad ${value}`}>
        {value}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={atMax ? 'Stock máximo alcanzado' : 'Aumentar cantidad'}
        onPress={onIncrease}
        disabled={atMax}
        hitSlop={4}
        style={({ pressed }) => [
          styles.btn,
          { backgroundColor: atMax ? 'transparent' : c.tintMuted, opacity: atMax ? 0.35 : pressed ? 0.7 : 1 },
        ]}>
        <Text style={[styles.btnText, { color: c.tint }]}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.pill,
    padding: 3,
    gap: 2,
  },
  btn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { fontSize: 22, fontWeight: '700', lineHeight: 26 },
  value: { fontSize: 16, fontWeight: '800', minWidth: 30, textAlign: 'center' },
});
