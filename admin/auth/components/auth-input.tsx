import type { IconName } from '@/components/ui/design';
import { Colors, Radius } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { MaterialIcons } from '@expo/vector-icons';
import { type ReactNode, useState } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

type Props = {
  label: string;
  icon: IconName;
  /** Elemento a la derecha de la etiqueta (p. ej. "Mostrar" contraseña). */
  labelRight?: ReactNode;
} & Pick<
  TextInputProps,
  | 'value'
  | 'onChangeText'
  | 'placeholder'
  | 'secureTextEntry'
  | 'keyboardType'
  | 'autoCapitalize'
  | 'autoCorrect'
  | 'autoComplete'
  | 'textContentType'
  | 'returnKeyType'
  | 'onSubmitEditing'
>;

/** Campo de inicio de sesión: etiqueta visible, icono a la izquierda y borde de foco. */
export function AuthInput({ label, icon, labelRight, ...input }: Props) {
  const c = Colors[useColorScheme() ?? 'light'];
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        <Text style={[styles.label, { color: c.text }]}>{label}</Text>
        {labelRight}
      </View>
      <View
        style={[
          styles.box,
          {
            backgroundColor: c.inputBackground,
            borderColor: focused ? c.tint : c.inputBorder,
            borderWidth: focused ? 1.5 : 1,
          },
        ]}>
        <MaterialIcons name={icon} size={20} color={focused ? c.tint : c.textMuted} />
        <TextInput
          {...input}
          accessibilityLabel={label}
          placeholderTextColor={c.textMuted}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.input, { color: c.text }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: 14, fontWeight: '600' },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
  },
  input: { flex: 1, fontSize: 16, paddingVertical: 12 },
});
