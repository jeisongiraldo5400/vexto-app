import { IconTile, type IconName } from '@/components/ui/design';
import { Colors, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

/** Encabezado de los modales de pantalla completa del POS (cobro, crédito). */
export function SheetHeader({
  icon,
  title,
  subtitle,
  onClose,
  closeLabel = 'Cancelar',
}: {
  icon: IconName;
  title: string;
  subtitle?: string;
  onClose: () => void;
  closeLabel?: string;
}) {
  const c = Colors[useColorScheme() ?? 'light'];
  return (
    <View style={[styles.header, { borderBottomColor: c.borderSubtle, backgroundColor: c.backgroundPaper }]}>
      <IconTile icon={icon} size={38} />
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={[styles.title, { color: c.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: c.textSecondary }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={onClose}
        hitSlop={12}
        style={({ pressed }) => [styles.close, { backgroundColor: pressed ? c.tintMuted : c.borderSubtle }]}>
        <Text style={[styles.closeText, { color: c.text }]}>{closeLabel}</Text>
      </Pressable>
    </View>
  );
}

/** Pie con el botón principal de los modales del POS. */
export function SheetFooter({
  bottomInset,
  label,
  onPress,
  disabled,
  busy,
  tint,
  onPrimary,
  children,
}: {
  bottomInset: number;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  tint: string;
  onPrimary: string;
  children?: ReactNode;
}) {
  const c = Colors[useColorScheme() ?? 'light'];
  return (
    <View
      style={[
        styles.footer,
        { paddingBottom: bottomInset + Spacing.md, borderTopColor: c.borderSubtle, backgroundColor: c.backgroundPaper },
      ]}>
      {children}
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        disabled={disabled}
        style={({ pressed }) => [
          styles.confirm,
          { backgroundColor: tint, opacity: disabled ? 0.7 : pressed ? 0.9 : 1 },
        ]}>
        {busy ? <ActivityIndicator color={onPrimary} style={styles.spinner} /> : null}
        <Text style={[styles.confirmText, { color: onPrimary }]}>{label}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  subtitle: { fontSize: 13 },
  close: {
    minHeight: 34,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    justifyContent: 'center',
  },
  closeText: { fontSize: 14, fontWeight: '700' },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    gap: Spacing.sm,
  },
  confirm: {
    minHeight: TouchTarget + 10,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  spinner: { marginRight: 2 },
  confirmText: { fontSize: 17, fontWeight: '800' },
});
