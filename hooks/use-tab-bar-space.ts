import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Alto de la barra de pestañas flotante (ver app/(app)/(tabs)/_layout.tsx). */
export const TAB_BAR_HEIGHT = 68;

/** Margen bajo la barra flotante: la zona de la barra de inicio del iPhone o 8 px. */
export function tabBarBottomMargin(insetBottom: number): number {
  return Math.max(insetBottom, 8);
}

/**
 * Espacio que ocupa la barra de pestañas flotante desde el borde inferior, más un respiro.
 * Úsalo como relleno inferior para que el contenido y los botones no queden debajo de ella.
 */
export function useTabBarSpace(gap = 16): number {
  const insets = useSafeAreaInsets();
  return TAB_BAR_HEIGHT + tabBarBottomMargin(insets.bottom) + gap;
}
