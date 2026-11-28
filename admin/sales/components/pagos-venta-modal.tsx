import { esCreditoInterno } from '@/admin/sales/constants/metodos-pago';
import {
  PagosMultiSelectSection,
  createInitialPagosLineasMobile,
  lineasToPayload,
  validarPagosLineasMobile,
  type PagoLineaMobile,
} from '@/admin/sales/components/pagos-multi-select-section';
import { SheetFooter, SheetHeader } from '@/admin/sales/components/sheet-header';
import { IconTile } from '@/components/ui/design';
import type { MetodoPago } from '@/core/types';
import { Colors, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { formatCurrency } from '@/core/format';
import { MaterialIcons } from '@expo/vector-icons';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export type { PagoLineaMobile };

type Props = {
  visible: boolean;
  metodos: MetodoPago[];
  totalVenta: number;
  almacenId: string | null;
  almacenes: { id: string; nombre: string }[];
  initialAlmacenId: string | null;
  onAlmacenChange: (id: string) => void;
  onConfirm: (lineas: PagoLineaMobile[]) => void;
  onClose: () => void;
  tint: string;
  onPrimary: string;
};

export function PagosVentaModal({
  visible,
  metodos,
  totalVenta,
  almacenId,
  almacenes,
  onAlmacenChange,
  onConfirm,
  onClose,
  tint,
  onPrimary,
}: Props) {
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme();
  const c = Colors[scheme ?? 'light'];
  const activos = useMemo(
    () => metodos.filter((m) => m.estado !== 'inactivo' && !esCreditoInterno(m.codigo)),
    [metodos],
  );

  const [lineas, setLineas] = useState<PagoLineaMobile[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [almacenModal, setAlmacenModal] = useState(false);

  useEffect(() => {
    if (visible && activos.length > 0) {
      // Cada apertura del cobro arranca con una línea por el total.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLineas(createInitialPagosLineasMobile(activos, totalVenta));
      setError(null);
    }
  }, [visible, totalVenta, activos]);

  function handleConfirm() {
    if (!almacenId) {
      setError('Selecciona un almacén');
      return;
    }
    const err = validarPagosLineasMobile(lineas, totalVenta, activos);
    if (err) {
      setError(err);
      return;
    }
    onConfirm(lineas);
  }

  const almacenNombre = almacenes.find((a) => a.id === almacenId)?.nombre ?? 'Seleccionar';

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: c.background, paddingTop: insets.top }]}>
        <SheetHeader
          icon="point-of-sale"
          title="Cobro"
          subtitle={`Total a cobrar ${formatCurrency(totalVenta)}`}
          onClose={onClose}
        />

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Almacén: ${almacenNombre}. Cambiar`}
            onPress={() => setAlmacenModal(true)}
            style={({ pressed }) => [
              styles.row,
              { borderColor: c.cardBorder, backgroundColor: pressed ? c.tintMuted : c.card },
            ]}>
            <IconTile icon="warehouse" size={32} tone="neutral" />
            <Text style={{ color: c.textSecondary, fontSize: 13, fontWeight: '600' }}>Almacén</Text>
            <Text style={{ flex: 1, textAlign: 'right', color: c.text, fontWeight: '700' }} numberOfLines={1}>
              {almacenNombre}
            </Text>
            <MaterialIcons name="chevron-right" size={20} color={c.textMuted} />
          </Pressable>

          <PagosMultiSelectSection
            metodos={activos}
            lineas={lineas}
            totalObjetivo={totalVenta}
            onLineasChange={setLineas}
            tint={tint}
            c={c}
            totalLabel="Total"
          />

          {error ? (
            <View style={[styles.errBox, { backgroundColor: c.error + '14', borderColor: c.error + '40' }]}>
              <MaterialIcons name="error-outline" size={18} color={c.error} />
              <Text style={{ flex: 1, color: c.error, fontWeight: '600' }}>{error}</Text>
            </View>
          ) : null}
        </ScrollView>

        <SheetFooter
          bottomInset={insets.bottom}
          label="Confirmar cobro"
          onPress={handleConfirm}
          tint={tint}
          onPrimary={onPrimary}
        />
      </View>

      <Modal visible={almacenModal} transparent animationType="fade">
        <Pressable style={styles.overlay} onPress={() => setAlmacenModal(false)}>
          <View style={[styles.sheet, { backgroundColor: c.card, paddingBottom: insets.bottom + 16 }]}>
            <Text style={{ color: c.text, fontSize: 17, fontWeight: '800', marginBottom: 8 }}>Seleccionar almacén</Text>
            {almacenes.map((a) => {
              const active = a.id === almacenId;
              return (
                <Pressable
                  key={a.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    onAlmacenChange(a.id);
                    setAlmacenModal(false);
                  }}
                  style={[styles.sheetItem, { borderTopColor: c.borderSubtle }]}>
                  <Text style={{ flex: 1, color: c.text, fontSize: 16, fontWeight: active ? '700' : '500' }}>
                    {a.nombre}
                  </Text>
                  {active ? <MaterialIcons name="check-circle" size={20} color={tint} /> : null}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl, gap: Spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: TouchTarget + 12,
    borderWidth: 1,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
  },
  errBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: { borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl, padding: Spacing.lg },
  sheetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TouchTarget + 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});

export { lineasToPayload };

export function lineasTienenCredito(_lineas: PagoLineaMobile[], _metodos: MetodoPago[]): boolean {
  return false;
}
