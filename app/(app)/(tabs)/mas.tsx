import { useAuth } from '@/admin/auth/hooks/use-auth';
import { useAuthStore } from '@/admin/auth/store/auth-store';
import { MenuGroup, type MenuIcon, type MenuItem } from '@/components/ui/menu-group';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { canAccess, canOpenPath } from '@/core/permissions';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { type Href, useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';

/** Colores de cada sección del menú (iconos). */
const TONO = {
  vender: '#2E7D5B',
  dinero: '#C77700',
  catalogo: '#2563EB',
  cuenta: '#64748B',
};

type Opcion = {
  title: string;
  description: string;
  icon: MenuIcon;
  href: string;
  /** Si no se indica, se muestra cuando la guarda de rutas deja abrir `href`. */
  visible?: boolean;
};

function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  return ((partes[0]?.[0] ?? '') + (partes[1]?.[0] ?? '')).toUpperCase() || 'V';
}

export default function MasScreen() {
  const c = Colors[useColorScheme() ?? 'light'];
  const router = useRouter();
  const { user, signOut } = useAuth();
  // Venta por chat guiada: solo si la empresa tiene el módulo "Venta por chat".
  const chatActivo = canOpenPath(user, '/(app)/chat-venta');

  const items = (tono: string, opciones: Opcion[]): MenuItem[] =>
    opciones
      .filter((o) => o.visible ?? canOpenPath(user, o.href))
      .map((o) => ({
        key: o.href,
        title: o.title,
        description: o.description,
        icon: o.icon,
        color: tono,
        onPress: () => router.push(o.href as Href),
      }));

  const vender = items(TONO.vender, [
    {
      title: 'Venta por chat',
      description: 'Vende paso a paso con botones.',
      icon: 'chat',
      // Pantalla con flecha de atrás (como pestaña oculta no se podía volver a Más).
      href: '/(app)/chat-venta',
      visible: chatActivo,
    },
    { title: 'Ventas', description: 'Historial, factura y anulación.', icon: 'receipt-long', href: '/(app)/ventas' },
    { title: 'Separados', description: 'Apartados, abonos y entregas.', icon: 'bookmark-border', href: '/(app)/separados' },
    { title: 'Devoluciones', description: 'Devoluciones sobre una venta.', icon: 'assignment-return', href: '/(app)/devoluciones' },
  ]);

  const dinero = items(TONO.dinero, [
    { title: 'Caja', description: 'Apertura, movimientos y cierre.', icon: 'point-of-sale', href: '/(app)/caja' },
    { title: 'Créditos', description: 'Saldos y abonos a crédito.', icon: 'credit-score', href: '/(app)/creditos' },
    { title: 'Pagos', description: 'Pagos recibidos y abonos.', icon: 'payments', href: '/(app)/pagos' },
    {
      title: 'Gastos',
      description: 'Consulta y registra gastos.',
      icon: 'money-off',
      href: '/(app)/gastos',
      visible: canAccess(user, 'finanzas', 'gastos:ver'),
    },
    {
      title: 'Balance general',
      description: 'Cuánta plata hay, utilidad, cartera e inventario.',
      icon: 'insights',
      href: '/(app)/balance',
    },
  ]);

  const catalogo = items(TONO.catalogo, [
    // Productos no va aquí: tiene su propia pestaña abajo.
    {
      title: 'Inventario',
      description: 'Stock, entradas, salidas y ajustes.',
      icon: 'warehouse',
      href: '/(app)/inventario',
      visible: canAccess(user, 'inventario', 'inventario:ver'),
    },
    { title: 'Clientes', description: 'Busca, crea y edita clientes.', icon: 'people-outline', href: '/(app)/clientes' },
  ]);

  const cuenta: MenuItem[] = [
    {
      key: 'perfil',
      title: 'Mi perfil',
      description: 'Tus datos y contraseña.',
      icon: 'person-outline',
      color: TONO.cuenta,
      onPress: () => router.push('/(app)/perfil' as Href),
    },
    {
      key: 'empresa',
      title: 'Cambiar empresa',
      description: 'Otra empresa asociada a tu usuario.',
      icon: 'swap-horiz',
      color: TONO.cuenta,
      // select-empresa solo se muestra con needsCompanyPick; con la marca, las
      // guardas de (app) e index llevan allí (navegar directo rebotaba a "/").
      onPress: () => useAuthStore.setState({ needsCompanyPick: true }),
    },
    {
      key: 'salir',
      title: 'Cerrar sesión',
      icon: 'logout',
      color: c.error,
      destructive: true,
      onPress: () => void signOut(),
    },
  ];

  const nombre = user?.fullName?.trim() || user?.email?.split('@')[0] || 'Usuario';

  return (
    <ScrollView
      style={{ backgroundColor: c.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: Spacing.lg, paddingBottom: 120, gap: Spacing.lg }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          padding: Spacing.lg,
          borderRadius: Radius.xl,
          backgroundColor: c.tint,
        }}>
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: 26,
            backgroundColor: 'rgba(255,255,255,0.22)',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text style={{ color: c.onPrimary, fontSize: 19, fontWeight: '800' }}>{iniciales(nombre)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.onPrimary, fontSize: 18, fontWeight: '800' }} numberOfLines={1}>
            {nombre}
          </Text>
          {user?.email ? (
            <Text style={{ color: c.onPrimary, opacity: 0.85, fontSize: 13, marginTop: 2 }} numberOfLines={1}>
              {user.email}
            </Text>
          ) : null}
        </View>
      </View>

      <MenuGroup title="Vender" items={vender} />
      <MenuGroup title="Dinero" items={dinero} />
      <MenuGroup title="Inventario y clientes" items={catalogo} />
      <MenuGroup title="Cuenta" items={cuenta} />
    </ScrollView>
  );
}
