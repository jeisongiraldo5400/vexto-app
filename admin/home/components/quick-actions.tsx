import { IconTile, type IconName, type Tone } from '@/components/ui/design';
import { Colors, Radius, Spacing, cardElevationShadow } from '@/constants/theme';
import { canAccess, canOpenPath } from '@/core/permissions';
import type { AuthUser } from '@/core/types';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { type Href, useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

export type QuickAction = {
  key: string;
  label: string;
  hint: string;
  icon: IconName;
  tone: Tone;
  href: string;
};

/** Accesos rápidos que el usuario puede abrir según su licencia y permisos. */
export function quickActionsFor(user: AuthUser | null): QuickAction[] {
  const all: (QuickAction & { visible: boolean })[] = [
    {
      key: 'venta',
      label: 'Nueva venta',
      hint: 'Escanea o busca productos y cobra',
      icon: 'point-of-sale',
      tone: 'brand',
      href: '/(app)/(tabs)/venta',
      visible: canAccess(user, 'pos', 'ventas:crear', 'pos:crear'),
    },
    {
      key: 'reparaciones',
      label: 'Mis reparaciones',
      hint: 'Órdenes asignadas y su progreso',
      icon: 'build',
      tone: 'warning',
      href: '/(app)/(tabs)/reparaciones',
      visible: canAccess(user, 'reparaciones', 'reparaciones:ver'),
    },
    {
      key: 'productos',
      label: 'Productos',
      hint: 'Catálogo, precios y stock',
      icon: 'inventory-2',
      tone: 'info',
      href: '/(app)/(tabs)/productos',
      visible: canOpenPath(user, '/productos'),
    },
    {
      key: 'ventas',
      label: 'Historial',
      hint: 'Ventas registradas',
      icon: 'receipt-long',
      tone: 'success',
      href: '/(app)/ventas',
      visible: canOpenPath(user, '/ventas'),
    },
    {
      key: 'clientes',
      label: 'Clientes',
      hint: 'Directorio y datos de contacto',
      icon: 'people',
      tone: 'neutral',
      href: '/(app)/clientes',
      visible: canOpenPath(user, '/clientes'),
    },
  ];
  return all.filter((a) => a.visible);
}

/** Cuadrícula de 2 columnas con un icono por acceso. */
export function QuickActionsGrid({ actions }: { actions: QuickAction[] }) {
  const c = Colors[useColorScheme() ?? 'light'];
  const router = useRouter();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md }}>
      {actions.map((a) => (
        <Pressable
          key={a.key}
          accessibilityRole="button"
          accessibilityLabel={a.label}
          accessibilityHint={a.hint}
          onPress={() => router.push(a.href as Href)}
          style={({ pressed }) => [
            cardElevationShadow(),
            {
              // Dos por fila descontando el espacio entre ellas.
              flexBasis: '47%',
              flexGrow: 1,
              minHeight: 112,
              padding: Spacing.md + 2,
              borderRadius: Radius.lg,
              borderWidth: 1,
              borderColor: c.cardBorder,
              backgroundColor: pressed ? c.tintMuted : c.card,
              gap: 10,
            },
          ]}>
          <IconTile icon={a.icon} tone={a.tone} size={40} />
          <View style={{ gap: 2 }}>
            <Text style={{ color: c.text, fontSize: 15, fontWeight: '700' }} numberOfLines={1}>
              {a.label}
            </Text>
            <Text style={{ color: c.textSecondary, fontSize: 12, lineHeight: 16 }} numberOfLines={2}>
              {a.hint}
            </Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}
