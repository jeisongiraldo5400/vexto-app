import { useTone, type IconName, type Tone } from '@/components/ui/design';
import { useThemeColors } from '@/components/ui/kit';
import { Radius, Spacing } from '@/constants/theme';
import { MaterialIcons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';

/** Aviso en línea (stock no disponible, resultado del escáner, búsqueda parecida…). */
export function CatalogNotice({
  icon,
  tone = 'info',
  children,
  actionLabel,
  onAction,
}: {
  icon: IconName;
  tone?: Tone;
  children: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const c = useThemeColors();
  const t = useTone(tone);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        padding: Spacing.md,
        borderRadius: Radius.md,
        backgroundColor: t.bg,
      }}>
      <MaterialIcons name={icon} size={20} color={t.fg} />
      <Text style={{ flex: 1, color: c.text, fontSize: 13, lineHeight: 18 }}>{children}</Text>
      {actionLabel && onAction ? (
        <Pressable accessibilityRole="button" hitSlop={8} onPress={onAction}>
          <Text style={{ color: t.fg, fontWeight: '700', fontSize: 13 }}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
