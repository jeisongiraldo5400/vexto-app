import { Colors, Radius, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { MaterialIcons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

export type MenuIcon = ComponentProps<typeof MaterialIcons>['name'];

export type MenuItem = {
  key: string;
  title: string;
  description?: string;
  icon: MenuIcon;
  /** Color del icono (cada sección tiene el suyo para ubicarse rápido). */
  color: string;
  onPress: () => void;
  destructive?: boolean;
};

/** Fila del menú: icono en un cuadro de color, título, descripción y flecha. */
export function MenuRow({ item }: { item: MenuItem }) {
  const c = Colors[useColorScheme() ?? 'light'];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.title}
      onPress={item.onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingVertical: 12,
        paddingHorizontal: Spacing.md,
        minHeight: 60,
        backgroundColor: pressed ? c.tintMuted : 'transparent',
      })}>
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: 11,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: item.color + '1F',
        }}>
        <MaterialIcons name={item.icon} size={21} color={item.color} />
      </View>
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
        }}>
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <Text
            style={{
              color: item.destructive ? c.error : c.text,
              fontSize: 16,
              fontWeight: '600',
            }}>
            {item.title}
          </Text>
          {item.description ? (
            <Text style={{ color: c.textSecondary, fontSize: 12.5, marginTop: 2 }} numberOfLines={2}>
              {item.description}
            </Text>
          ) : null}
        </View>
        {item.destructive ? null : <MaterialIcons name="chevron-right" size={22} color={c.textMuted} />}
      </View>
    </Pressable>
  );
}

/** Grupo de filas con título, como los ajustes del teléfono. No se muestra si está vacío. */
export function MenuGroup({ title, items, footer }: { title: string; items: MenuItem[]; footer?: ReactNode }) {
  const c = Colors[useColorScheme() ?? 'light'];
  if (items.length === 0) return null;
  return (
    <View style={{ gap: 8 }}>
      <Text
        style={{
          color: c.textSecondary,
          fontSize: 12.5,
          fontWeight: '700',
          letterSpacing: 0.6,
          textTransform: 'uppercase',
          marginLeft: 6,
        }}>
        {title}
      </Text>
      <View
        style={{
          backgroundColor: c.card,
          borderRadius: Radius.lg,
          borderWidth: 1,
          borderColor: c.cardBorder,
          overflow: 'hidden',
        }}>
        {items.map((it, i) => (
          <View key={it.key}>
            {i > 0 ? (
              // Separador alineado con el texto (no con el icono), como en iOS.
              <View style={{ height: 1, marginLeft: Spacing.md + 52, backgroundColor: c.borderSubtle }} />
            ) : null}
            <MenuRow item={it} />
          </View>
        ))}
      </View>
      {footer}
    </View>
  );
}
