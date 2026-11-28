import { Colors, Radius, Spacing, primaryGlowShadow } from '@/constants/theme';
import { formatCurrency, formatNumber } from '@/core/format';
import { MaterialIcons } from '@expo/vector-icons';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  c: (typeof Colors)[keyof typeof Colors];
  /** Espacio inferior: la barra de pestañas flotante (ver `useTabBarSpace`). */
  bottomInset: number;
  total: number;
  /** Unidades en el carrito (opcional, se muestra junto al total). */
  unidades?: number;
  submitErr: string | null;
  ventaPending: boolean;
  creditoPending: boolean;
  onCobrar: () => void;
  onCredito: () => void;
};

/** Pie fijo del POS: total destacado, error de envío y botones de cobro/crédito. */
export function VentaFooter({
  c,
  bottomInset,
  total,
  unidades,
  submitErr,
  ventaPending,
  creditoPending,
  onCobrar,
  onCredito,
}: Props) {
  const busy = ventaPending || creditoPending;
  return (
    <View
      style={[
        styles.footer,
        footerShadow(),
        {
          borderColor: c.cardBorder,
          backgroundColor: c.backgroundPaper,
          paddingBottom: bottomInset + Spacing.sm,
        },
      ]}>
      <View style={styles.totalRow}>
        <View style={{ gap: 2 }}>
          <Text style={[styles.totalLabel, { color: c.textSecondary }]}>Total aprox.</Text>
          {unidades ? (
            <Text style={[styles.unidades, { color: c.textMuted }]}>
              {`${formatNumber(unidades)} ${unidades === 1 ? 'unidad' : 'unidades'}`}
            </Text>
          ) : null}
        </View>
        <Text style={[styles.totalValue, { color: c.text }]} numberOfLines={1} adjustsFontSizeToFit>
          {formatCurrency(total)}
        </Text>
      </View>

      {submitErr ? (
        <View style={[styles.errBox, { backgroundColor: c.error + '14', borderColor: c.error + '40' }]}>
          <MaterialIcons name="error-outline" size={18} color={c.error} />
          <Text style={[styles.errText, { color: c.error }]} accessibilityLiveRegion="polite">
            {submitErr}
          </Text>
        </View>
      ) : null}

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.creditoBtn,
            {
              borderColor: c.tint,
              backgroundColor: pressed ? c.tintMuted : 'transparent',
              opacity: creditoPending ? 0.6 : 1,
            },
          ]}
          onPress={() => void onCredito()}
          disabled={busy}>
          {creditoPending ? (
            <ActivityIndicator color={c.tint} />
          ) : (
            <>
              <MaterialIcons name="event-note" size={18} color={c.tint} />
              <Text style={[styles.creditoBtnText, { color: c.tint }]} numberOfLines={1}>
                Vender a crédito
              </Text>
            </>
          )}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.confirm,
            primaryGlowShadow(),
            { backgroundColor: c.tint, opacity: ventaPending ? 0.7 : pressed ? 0.9 : 1 },
          ]}
          onPress={() => void onCobrar()}
          disabled={busy}>
          {ventaPending ? (
            <ActivityIndicator color={c.onPrimary} />
          ) : (
            <>
              <MaterialIcons name="point-of-sale" size={20} color={c.onPrimary} />
              <Text style={[styles.confirmText, { color: c.onPrimary }]} numberOfLines={1}>
                Registrar venta
              </Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

/** Sombra hacia arriba para separar el pie del contenido que se desplaza. */
function footerShadow() {
  return Platform.select({
    ios: { shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.06, shadowRadius: 12 },
    android: { elevation: 12 },
    default: {},
  });
}

const styles = StyleSheet.create({
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 0,
    gap: Spacing.sm + 2,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.md,
  },
  totalLabel: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
  unidades: { fontSize: 12, fontWeight: '500' },
  totalValue: { flexShrink: 1, fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  errBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  errText: { flex: 1, fontSize: 13, fontWeight: '600', lineHeight: 18 },
  actions: { flexDirection: 'row', gap: Spacing.sm + 2 },
  creditoBtn: {
    flex: 1,
    minHeight: 52,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  creditoBtnText: { fontSize: 15, fontWeight: '700', flexShrink: 1 },
  confirm: {
    flex: 1.4,
    minHeight: 52,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 8,
  },
  confirmText: { fontSize: 17, fontWeight: '800', flexShrink: 1 },
});
