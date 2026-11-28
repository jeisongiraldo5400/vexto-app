import { IconTile } from '@/components/ui/design';
import { Colors, Radius } from '@/constants/theme';
import { MaterialIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  c: (typeof Colors)[keyof typeof Colors];
  showClear: boolean;
  onClear: () => void;
};

/** Barra superior del chat: identidad del asistente y botón para empezar de nuevo. */
export function ChatHeader ({ c, showClear, onClear }: Props) {
  return (
    <View style={[styles.header, { backgroundColor: c.backgroundPaper, borderBottomColor: c.borderSubtle }]}>
      <View>
        <IconTile icon="support-agent" size={38} />
        <View style={[styles.online, { backgroundColor: c.success, borderColor: c.backgroundPaper }]} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.headerTitle, { color: c.text }]}>Venta por Chat</Text>
        <Text style={[styles.headerSubtitle, { color: c.textSecondary }]}>
          Venta guiada paso a paso
        </Text>
      </View>
      {showClear && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Limpiar conversación"
          onPress={onClear}
          hitSlop={8}
          style={({ pressed }) => [
            styles.clearBtn,
            { backgroundColor: pressed ? c.error + '29' : c.error + '14' },
          ]}>
          <MaterialIcons name="delete-sweep" size={16} color={c.error} />
          <Text style={{ color: c.error, fontSize: 13, fontWeight: '700' }}>
            Limpiar
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  online: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: Radius.pill,
  },
});
