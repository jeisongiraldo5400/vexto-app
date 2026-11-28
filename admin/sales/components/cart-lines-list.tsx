import { IconTile } from '@/components/ui/design';
import { Colors, Radius, Spacing, cardElevationShadow } from '@/constants/theme';
import { formatCurrency } from '@/core/format';
import type { Producto } from '@/core/types';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { MaterialIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { QtyStepper } from './qty-stepper';

export type CartLine = {
  producto: Producto;
  cantidad: number;
  stockDisponible: number | null;
};

type Props = {
  cart: CartLine[];
  onChangeQty: (productoId: string, qty: number) => void;
  onScanPress?: () => void;
};

function lineCount(cart: CartLine[]) {
  return cart.reduce((n, l) => n + l.cantidad, 0);
}

/** Carrito del POS: encabezado con contador y una tarjeta por producto con su stepper. */
export function CartLinesList({ cart, onChangeQty, onScanPress }: Props) {
  const scheme = useColorScheme();
  const c = Colors[scheme ?? 'light'];
  const count = lineCount(cart);
  const empty = cart.length === 0;

  return (
    <View style={[cardElevationShadow(), styles.panel, { borderColor: c.cardBorder, backgroundColor: c.card }]}>
      <View style={styles.panelHeader}>
        <IconTile icon="shopping-cart" size={32} />
        <Text style={[styles.panelTitle, { color: c.text }]}>Carrito</Text>
        <View style={styles.headerActions}>
          {onScanPress ? (
            <Pressable
              accessibilityRole="button"
              onPress={onScanPress}
              style={({ pressed }) => [styles.scanBtn, { backgroundColor: c.tint, opacity: pressed ? 0.85 : 1 }]}>
              <MaterialIcons name="qr-code-scanner" size={16} color={c.onPrimary} />
              <Text style={[styles.scanBtnText, { color: c.onPrimary }]}>Escanear</Text>
            </Pressable>
          ) : null}
          <View
            style={[styles.badge, { backgroundColor: empty ? c.borderSubtle : c.tint }]}
            accessibilityLabel={`${count} unidades en el carrito`}>
            <Text style={[styles.badgeText, { color: empty ? c.textSecondary : c.onPrimary }]}>{count}</Text>
          </View>
        </View>
      </View>

      {empty ? (
        <View style={[styles.emptyBox, { borderColor: c.border, backgroundColor: c.background }]}>
          <MaterialIcons name="add-shopping-cart" size={30} color={c.textMuted} />
          <Text style={[styles.emptyTitle, { color: c.textSecondary }]}>Sin productos aún</Text>
          <Text style={[styles.emptySub, { color: c.textMuted }]}>
            Busca arriba por nombre, código o código de barras, o escanéalo.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {cart.map((item) => (
            <CartLineCard key={item.producto.id} item={item} onChangeQty={onChangeQty} />
          ))}
        </View>
      )}
    </View>
  );
}

function CartLineCard({
  item,
  onChangeQty,
}: {
  item: CartLine;
  onChangeQty: (productoId: string, qty: number) => void;
}) {
  const c = Colors[useColorScheme() ?? 'light'];
  const atMax = item.stockDisponible !== null && item.cantidad >= item.stockDisponible;
  const subtotal = item.producto.precioVenta * item.cantidad;
  return (
    <View style={[styles.lineRow, { backgroundColor: c.background, borderColor: c.borderSubtle }]}>
      <View style={styles.lineTop}>
        <Text style={[styles.lineTitle, { color: c.text }]} numberOfLines={2}>
          {item.producto.nombre}
        </Text>
      </View>
      <Text style={[styles.lineSub, { color: c.textSecondary }]}>
        {formatCurrency(item.producto.precioVenta)} c/u ·{' '}
        <Text style={[styles.lineSubtotal, { color: c.text }]}>{formatCurrency(subtotal)}</Text>
      </Text>
      <View style={styles.lineBottom}>
        {item.stockDisponible !== null ? (
          <View style={[styles.stockPill, { backgroundColor: atMax ? c.error + '1A' : c.borderSubtle }]}>
            <Text style={[styles.stockHint, { color: atMax ? c.error : c.textSecondary }]}>
              {atMax ? `Máx. disponible: ${item.stockDisponible}` : `Disponible: ${item.stockDisponible}`}
            </Text>
          </View>
        ) : (
          <View />
        )}
        <QtyStepper
          value={item.cantidad}
          atMax={atMax}
          onDecrease={() => onChangeQty(item.producto.id, item.cantidad - 1)}
          onIncrease={() => {
            if (!atMax) onChangeQty(item.producto.id, item.cantidad + 1);
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  panelHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  panelTitle: { flex: 1, fontSize: 17, fontWeight: '800', letterSpacing: -0.3 },
  badge: {
    minWidth: 28,
    height: 28,
    paddingHorizontal: 8,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 14, fontWeight: '800' },
  emptyBox: {
    minHeight: 120,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
    gap: 4,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', marginTop: 4 },
  emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 18 },
  list: { gap: Spacing.sm + 2 },
  lineRow: {
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 4,
  },
  lineTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  lineTitle: { flex: 1, fontSize: 15, fontWeight: '700', lineHeight: 20 },
  lineSub: { fontSize: 13 },
  lineSubtotal: { fontSize: 14, fontWeight: '800' },
  lineBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 6,
  },
  stockPill: { borderRadius: Radius.pill, paddingHorizontal: 10, paddingVertical: 4, flexShrink: 1 },
  stockHint: { fontSize: 12, fontWeight: '700' },
  scanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: Radius.pill,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  scanBtnText: { fontSize: 13, fontWeight: '700' },
});
