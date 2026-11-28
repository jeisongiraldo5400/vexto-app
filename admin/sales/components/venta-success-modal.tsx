import { Colors, Radius, Spacing, TouchTarget, cardElevationShadow } from '@/constants/theme';
import { MaterialIcons } from '@expo/vector-icons';
import { formatCurrency } from '@/core/format';
import type { VentaResponse } from '@/core/types';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

type Props = {
  visible: boolean;
  venta: VentaResponse | null;
  tint: string;
  onPrimary: string;
  onClose: () => void;
};

export function VentaSuccessModal({ visible, venta, tint, onPrimary, onClose }: Props) {
  const scheme = useColorScheme();
  const c = Colors[scheme ?? 'light'];

  if (!venta) return null;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.wrap}>
        <View style={[cardElevationShadow(), styles.card, { backgroundColor: c.backgroundPaper }]}>
          <View style={[styles.checkHalo, { backgroundColor: c.success + '1F' }]}>
            <View style={[styles.check, { backgroundColor: c.success }]}>
              <MaterialIcons name="check" size={34} color="#ffffff" />
            </View>
          </View>
          <Text style={[styles.title, { color: c.text }]} accessibilityRole="header">
            Venta registrada
          </Text>
          <View style={[styles.facturaPill, { backgroundColor: c.tintMuted }]}>
            <MaterialIcons name="receipt-long" size={16} color={tint} />
            <Text style={[styles.factura, { color: tint }]}>Factura {venta.numeroFactura}</Text>
          </View>

          <ScrollView
            style={styles.itemsScroll}
            contentContainerStyle={styles.itemsContent}
            showsVerticalScrollIndicator={false}>
            {venta.items.map((item) => (
              <View
                key={item.productoId}
                style={[styles.itemRow, { borderBottomColor: c.border }]}>
                <View style={styles.itemInfo}>
                  <Text style={[styles.itemName, { color: c.text }]} numberOfLines={2}>
                    {item.productoNombre}
                  </Text>
                  <Text style={[styles.itemMeta, { color: c.textSecondary }]}>
                    {item.cantidad} × {formatCurrency(item.precioUnitario)}
                  </Text>
                </View>
                <Text style={[styles.itemSubtotal, { color: c.text }]}>
                  {formatCurrency(item.subtotal)}
                </Text>
              </View>
            ))}
          </ScrollView>

          <View style={[styles.totalRow, { borderTopColor: c.border }]}>
            <Text style={[styles.totalLabel, { color: c.textSecondary }]}>Total</Text>
            <Text style={[styles.totalValue, { color: c.text }]}>
              {formatCurrency(venta.total)}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [styles.btn, { backgroundColor: tint, opacity: pressed ? 0.9 : 1 }]}
            onPress={onClose}>
            <MaterialIcons name="add-shopping-cart" size={20} color={onPrimary} />
            <Text style={[styles.btnText, { color: onPrimary }]}>Nueva venta</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    alignItems: 'stretch',
    width: '100%',
    maxWidth: 400,
    maxHeight: '85%',
  },
  checkHalo: {
    alignSelf: 'center',
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  check: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '800', textAlign: 'center', letterSpacing: -0.4 },
  facturaPill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: Spacing.sm,
  },
  factura: { fontSize: 14, fontWeight: '700' },
  itemsScroll: { marginTop: 16, maxHeight: 220 },
  itemsContent: { gap: 0 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  itemInfo: { flex: 1, minWidth: 0, marginRight: 12 },
  itemName: { fontSize: 15, fontWeight: '600' },
  itemMeta: { fontSize: 13, marginTop: 2 },
  itemSubtotal: { fontSize: 15, fontWeight: '700' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  totalLabel: { fontSize: 16, fontWeight: '600' },
  totalValue: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  btn: {
    borderRadius: Radius.md,
    minHeight: TouchTarget + 10,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  btnText: { fontSize: 18, fontWeight: '700' },
});
