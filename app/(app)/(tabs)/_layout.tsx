import { useAuth } from '@/admin/auth/hooks/use-auth';
import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors, Radius, TouchTarget } from '@/constants/theme';
import { canOpenPath } from '@/core/permissions';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { TAB_BAR_HEIGHT, tabBarBottomMargin } from '@/hooks/use-tab-bar-space';
import { Tabs } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function HeaderTitleVenta() {
  const scheme = useColorScheme();
  const c = Colors[scheme ?? 'light'];
  const { user } = useAuth();
  const name = user?.fullName?.trim() || user?.email?.split('@')[0] || '';
  return (
    <View style={{ alignItems: 'center' }}>
      <Text style={{ fontSize: 17, fontWeight: '700', color: c.text }}>POS</Text>
      {name ? (
        <Text style={{ fontSize: 12, fontWeight: '500', color: c.textSecondary, marginTop: 2 }} numberOfLines={1}>
          {name}
        </Text>
      ) : null}
    </View>
  );
}

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const c = Colors[colorScheme ?? 'light'];
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const ventaHabilitada = canOpenPath(user, '/venta');
  const reparacionesHabilitado = canOpenPath(user, '/reparaciones');
  const productosHabilitado = canOpenPath(user, '/productos');

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: c.tint,
        tabBarInactiveTintColor: c.tabIconDefault,
        tabBarStyle: {
          backgroundColor: c.backgroundPaper,
          borderTopColor: c.borderSubtle,
          height: TAB_BAR_HEIGHT,
          paddingTop: 7,
          paddingBottom: 8,
          marginHorizontal: 12,
          // Flota sobre la barra de inicio del iPhone en lugar de taparla.
          marginBottom: tabBarBottomMargin(insets.bottom),
          borderRadius: Radius.xl,
          position: 'absolute',
          shadowColor: '#000',
          shadowOpacity: 0.1,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
          elevation: 8,
        },
        tabBarItemStyle: { minHeight: TouchTarget, borderRadius: Radius.lg },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        headerShown: true,
        headerStyle: { backgroundColor: c.background },
        // Sin la línea marcada bajo el encabezado.
        headerShadowVisible: false,
        headerTintColor: c.text,
        headerTitleStyle: { fontWeight: '600', color: c.text },
        tabBarButton: HapticTab,
        // Con el teclado abierto la barra se oculta y deja ver los botones de la pantalla.
        tabBarHideOnKeyboard: true,
      }}>
      <Tabs.Screen
        name="inicio"
        options={{
          title: 'Inicio',
          // El inicio tiene su propio saludo arriba; el encabezado "Inicio" sobraba.
          headerShown: false,
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="house.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="venta"
        options={{
          href: ventaHabilitada ? undefined : null,
          // Igual que en la web: el modo POS directamente en el celular.
          title: 'POS',
          tabBarLabel: 'POS',
          headerTitle: () => <HeaderTitleVenta />,
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="barcode.viewfinder" color={color} />,
        }}
      />
      <Tabs.Screen
        name="productos"
        options={{
          title: 'Productos',
          headerTitle: 'Productos',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="cube.box.fill" color={color} />,
          // Acceso directo al catálogo: buscar por nombre, código o código de barras.
          href: productosHabilitado ? undefined : null,
        }}
      />
      <Tabs.Screen
        name="reparaciones"
        options={{
          title: 'Reparaciones',
          headerTitle: 'Mis reparaciones',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="wrench.fill" color={color} />,
          href: reparacionesHabilitado ? undefined : null,
        }}
      />
      <Tabs.Screen
        name="chat-venta"
        options={{
          title: 'Chat',
          headerTitle: 'Venta por Chat',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="bubble.left.and.bubble.right" color={color} />,
          href: null,
        }}
      />
      <Tabs.Screen
        name="mas"
        options={{
          title: 'Más',
          headerTitle: 'Más opciones',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="square.grid.2x2.fill" color={color} />,
        }}
      />
    </Tabs>
  );
}
