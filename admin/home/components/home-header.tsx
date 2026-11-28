import { Colors, Radius, Spacing } from '@/constants/theme';
import type { AuthUser } from '@/core/types';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Text, View } from 'react-native';

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

/** "Jueves, 27 de noviembre" (sin depender de Intl). */
export function fechaLarga(d = new Date()): string {
  const txt = `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
  return txt.charAt(0).toUpperCase() + txt.slice(1);
}

export function saludo(d = new Date()): string {
  const h = d.getHours();
  if (h < 12) return 'Buenos días';
  if (h < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

export function primerNombre(user: AuthUser | null): string {
  return user?.fullName?.trim().split(/\s+/)[0] || user?.email?.split('@')[0] || '';
}

function iniciales(user: AuthUser | null): string {
  const partes = (user?.fullName ?? '').trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return (user?.email?.[0] ?? 'V').toUpperCase();
  return (partes[0][0] + (partes[1]?.[0] ?? '')).toUpperCase();
}

/**
 * Encabezado propio de Inicio (la pestaña no muestra barra de navegación): saludo,
 * nombre, fecha de hoy y avatar con las iniciales.
 */
export function HomeHeader({ user, eyebrow }: { user: AuthUser | null; eyebrow: string }) {
  const c = Colors[useColorScheme() ?? 'light'];
  const nombre = primerNombre(user);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.xs }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: c.textSecondary, fontSize: 14, fontWeight: '600' }}>{eyebrow}</Text>
        <Text
          style={{ color: c.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.8 }}
          numberOfLines={1}
          accessibilityRole="header">
          {nombre ? `Hola, ${nombre}` : 'Hola'}
        </Text>
        <Text style={{ color: c.textMuted, fontSize: 13, fontWeight: '500' }}>{fechaLarga()}</Text>
      </View>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no"
        style={{
          width: 48,
          height: 48,
          borderRadius: Radius.pill,
          backgroundColor: c.tint,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 3,
          borderColor: c.tintMuted,
        }}>
        <Text style={{ color: c.onPrimary, fontSize: 17, fontWeight: '800' }}>{iniciales(user)}</Text>
      </View>
    </View>
  );
}

/** Título de sección en mayúsculas pequeñas. */
export function HomeSectionTitle({ children }: { children: string }) {
  const c = Colors[useColorScheme() ?? 'light'];
  return (
    <Text
      style={{
        color: c.textSecondary,
        fontSize: 12,
        fontWeight: '800',
        letterSpacing: 0.8,
        textTransform: 'uppercase',
        marginTop: Spacing.sm,
      }}>
      {children}
    </Text>
  );
}
