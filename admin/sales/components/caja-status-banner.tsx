import { useAuthStore } from '@/admin/auth/store/auth-store';
import type { CajaStatus } from '@/admin/cash-register/hooks';
import { formatFechaHora } from '@/admin/cash-register/adapters';
import { IconTile } from '@/components/ui/design';
import { Colors, Radius, Spacing, TouchTarget, cardElevationShadow } from '@/constants/theme';
import { CAJA_ROUTE } from '@/core/caja/caja-guard';
import { canAccess } from '@/core/permissions';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { MaterialIcons } from '@expo/vector-icons';
import { type Href, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

/**
 * Estado de la caja en el POS. No se muestra si la empresa no usa el módulo `caja`
 * o si el usuario no puede consultarla.
 *
 * - Abierta: fila compacta en verde que lleva a la caja.
 * - Cerrada: tarjeta de alerta con icono, explicación y botón para abrirla (o verla).
 */
export function CajaStatusBanner({ status }: { status: CajaStatus }) {
  const c = Colors[useColorScheme() ?? 'light'];
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  if (!status.habilitada || !status.consultable || status.isLoading) return null;

  const irACaja = () => router.push(CAJA_ROUTE as Href);

  if (status.abierta) {
    const texto = `Caja abierta · desde ${formatFechaHora(status.sesion?.abiertaAt)}`;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${texto}. Ir a caja`}
        onPress={irACaja}
        style={({ pressed }) => [
          styles.openRow,
          { borderColor: c.success + '55', backgroundColor: pressed ? c.success + '29' : c.success + '14' },
        ]}>
        <View style={[styles.dot, { backgroundColor: c.success }]} />
        <Text style={[styles.openText, { color: c.success }]} numberOfLines={1}>
          {texto}
        </Text>
        <MaterialIcons name="chevron-right" size={20} color={c.success} />
      </Pressable>
    );
  }

  const puedeAbrir = canAccess(user, 'caja', 'caja:abrir');
  return (
    <View
      accessibilityRole="alert"
      style={[
        cardElevationShadow(),
        styles.alertCard,
        { backgroundColor: c.card, borderColor: c.warning + '66' },
      ]}>
      <View style={[styles.alertStripe, { backgroundColor: c.warning }]} />
      <IconTile icon="lock-outline" tone="warning" size={40} />
      <View style={styles.alertBody}>
        <Text style={[styles.alertTitle, { color: c.text }]}>Caja cerrada</Text>
        <Text style={[styles.alertText, { color: c.textSecondary }]}>
          Ábrela para poder cobrar. Puedes armar el carrito mientras tanto.
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={puedeAbrir ? 'Abrir caja' : 'Ver caja'}
        onPress={irACaja}
        hitSlop={6}
        style={({ pressed }) => [
          styles.alertBtn,
          { backgroundColor: pressed ? c.warning + '33' : c.warning + '1F' },
        ]}>
        <Text style={[styles.alertBtnText, { color: c.warning }]}>{puedeAbrir ? 'Abrir caja' : 'Ver caja'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  openRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: TouchTarget,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  openText: { flex: 1, fontSize: 14, fontWeight: '700' },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    paddingLeft: Spacing.md + 4,
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  alertStripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  alertBody: { flex: 1, gap: 2 },
  alertTitle: { fontSize: 15, fontWeight: '800' },
  alertText: { fontSize: 13, lineHeight: 18 },
  alertBtn: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
    justifyContent: 'center',
  },
  alertBtnText: { fontSize: 13, fontWeight: '800' },
});
