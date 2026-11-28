import { IconTile, type IconName } from '@/components/ui/design';
import { Colors, Radius, Spacing, TouchTarget } from '@/constants/theme';
import type { Almacen, MetodoPago } from '@/core/types';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { MaterialIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Props = {
  almacenes: Almacen[];
  metodos?: MetodoPago[];
  almacenId: string | null;
  metodoPagoId?: string | null;
  hideMetodo?: boolean;
  tint: string;
  tintMuted: string;
  onAlmacen: (id: string) => void;
  onMetodo?: (id: string) => void;
};

/**
 * Fila compacta "icono · etiqueta · valor". Con `onPress` abre el selector (chevron);
 * sin él solo informa (p. ej. un único almacén).
 */
function SelectorRow({
  icon,
  label,
  value,
  onPress,
  tint,
}: {
  icon: IconName;
  label: string;
  value: string;
  onPress?: () => void;
  tint: string;
}) {
  const c = Colors[useColorScheme() ?? 'light'];
  const body = (
    <>
      <IconTile icon={icon} size={32} tone="neutral" />
      <Text style={[styles.selectorLabel, { color: c.textSecondary }]}>{label}</Text>
      <Text style={[styles.selectorValue, { color: c.text }]} numberOfLines={1}>
        {value}
      </Text>
      {onPress ? (
        <View style={styles.changeWrap}>
          <Text style={[styles.changeText, { color: tint }]}>Cambiar</Text>
          <MaterialIcons name="chevron-right" size={20} color={tint} />
        </View>
      ) : null}
    </>
  );
  const base = [styles.selectorRow, { borderColor: c.cardBorder }];
  if (!onPress) return <View style={[base, { backgroundColor: c.card }]}>{body}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}. Cambiar`}
      onPress={onPress}
      style={({ pressed }) => [base, { backgroundColor: pressed ? c.tintMuted : c.card }]}>
      {body}
    </Pressable>
  );
}

function OptionListModal({
  visible,
  title,
  options,
  selectedId,
  tint,
  tintMuted,
  onSelect,
  onClose,
}: {
  visible: boolean;
  title: string;
  options: { id: string; label: string }[];
  selectedId: string | null;
  tint: string;
  tintMuted: string;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const c = Colors[useColorScheme() ?? 'light'];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.modalBackdrop, { paddingTop: insets.top + 12 }]}>
        <View style={[styles.modalCard, { backgroundColor: c.backgroundPaper }]}>
          <View style={[styles.grabber, { backgroundColor: c.border }]} />
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: c.text }]}>{title}</Text>
            <Pressable accessibilityRole="button" onPress={onClose} style={styles.modalCloseBtn} hitSlop={8}>
              <Text style={[styles.modalCloseText, { color: c.textSecondary }]}>Cerrar</Text>
            </Pressable>
          </View>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}>
            <View style={styles.optionsList}>
              {options.map((opt) => {
                const active = selectedId === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      onSelect(opt.id);
                      onClose();
                    }}
                    style={[
                      styles.optionChip,
                      {
                        borderColor: active ? tint : c.cardBorder,
                        backgroundColor: active ? tintMuted : c.card,
                      },
                    ]}>
                    <Text style={[styles.optionChipText, { color: c.text }]}>{opt.label}</Text>
                    {active ? <MaterialIcons name="check-circle" size={22} color={tint} /> : null}
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function WarehousePaymentPicker({
  almacenes,
  metodos = [],
  almacenId,
  metodoPagoId = null,
  hideMetodo = false,
  tint,
  tintMuted,
  onAlmacen,
  onMetodo,
}: Props) {
  const [showAlmacen, setShowAlmacen] = useState(false);
  const [showMetodo, setShowMetodo] = useState(false);

  const almacenSeleccionado = almacenes.find((a) => a.id === almacenId);
  const metodoSeleccionado = metodos.find((m) => m.id === metodoPagoId);

  return (
    <>
      <View style={styles.container}>
        {almacenes.length > 1 ? (
          <SelectorRow
            icon="warehouse"
            label="Almacén"
            value={almacenSeleccionado?.nombre ?? 'Seleccionar…'}
            tint={tint}
            onPress={() => setShowAlmacen(true)}
          />
        ) : almacenes.length === 1 ? (
          <SelectorRow icon="warehouse" label="Almacén" value={almacenes[0].nombre} tint={tint} />
        ) : null}

        {metodos.length > 1 && !hideMetodo ? (
          <SelectorRow
            icon="payments"
            label="Pago"
            value={metodoSeleccionado?.nombre ?? 'Seleccionar…'}
            tint={tint}
            onPress={() => setShowMetodo(true)}
          />
        ) : metodos.length === 1 && !hideMetodo ? (
          <SelectorRow icon="payments" label="Pago" value={metodos[0].nombre} tint={tint} />
        ) : null}
      </View>

      <OptionListModal
        visible={showAlmacen}
        title="Seleccionar almacén"
        options={almacenes.map((a) => ({ id: a.id, label: a.nombre }))}
        selectedId={almacenId}
        tint={tint}
        tintMuted={tintMuted}
        onSelect={onAlmacen}
        onClose={() => setShowAlmacen(false)}
      />

      {!hideMetodo ? (
        <OptionListModal
          visible={showMetodo}
          title="Seleccionar método de pago"
          options={metodos.map((m) => ({ id: m.id, label: m.nombre }))}
          selectedId={metodoPagoId}
          tint={tint}
          tintMuted={tintMuted}
          onSelect={(id) => onMetodo?.(id)}
          onClose={() => setShowMetodo(false)}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.sm },
  selectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TouchTarget + 12,
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    gap: 10,
  },
  selectorLabel: { fontSize: 13, fontWeight: '600' },
  selectorValue: { flex: 1, fontSize: 15, fontWeight: '700', textAlign: 'right' },
  changeWrap: { flexDirection: 'row', alignItems: 'center' },
  changeText: { fontSize: 13, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    maxHeight: '80%',
    flex: 1,
  },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginBottom: Spacing.md },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  modalCloseBtn: { paddingVertical: 4, paddingHorizontal: 8 },
  modalCloseText: { fontSize: 15, fontWeight: '600' },
  optionsList: { gap: Spacing.sm, paddingBottom: Spacing.lg },
  optionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radius.md,
    borderWidth: 1.5,
    minHeight: TouchTarget + 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  optionChipText: { fontSize: 16, fontWeight: '600' },
});
