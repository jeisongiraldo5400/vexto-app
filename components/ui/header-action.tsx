import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { MaterialIcons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import type { ComponentProps } from 'react';
import { Platform, Pressable } from 'react-native';

type Props = {
  /** Texto para lectores de pantalla (p. ej. "Nuevo cliente"). */
  label: string;
  onPress: () => void;
  icon?: ComponentProps<typeof MaterialIcons>['name'];
};

function HeaderIconButton({ label, onPress, icon = 'add' }: Props) {
  const c = Colors[useColorScheme() ?? 'light'];
  // En iOS 26 el sistema ya dibuja un botón de vidrio alrededor: solo va el icono.
  const ios = Platform.OS === 'ios';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => ({
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: ios ? 'transparent' : c.tintMuted,
        opacity: pressed ? 0.6 : 1,
      })}>
      <MaterialIcons name={icon} size={26} color={c.tint} />
    </Pressable>
  );
}

/**
 * Acción principal de una lista ("Nuevo cliente", "Nuevo gasto"…) como botón "+" en el
 * encabezado, junto al título, en lugar de un botón grande dentro de la pantalla.
 */
export function HeaderAction(props: Props) {
  return <Stack.Screen options={{ headerRight: () => <HeaderIconButton {...props} /> }} />;
}
