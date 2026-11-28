import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { MaterialIcons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Keyboard,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

type Props = {
  onSend: (text: string) => void;
  disabled?: boolean;
  placeholder?: string;
  /** Teclado numérico cuando se pide una cantidad, un precio o un monto. */
  numerico?: boolean;
};

export function ChatInputBar({ onSend, disabled, placeholder = 'Escribe aquí…', numerico = false }: Props) {
  const scheme = useColorScheme();
  const c = Colors[scheme ?? 'light'];
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const canSend = !disabled && !!text.trim();

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setText('');
    Keyboard.dismiss();
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: c.backgroundPaper,
          borderTopColor: c.border,
        },
      ]}>
      <View
        style={[
          styles.inputWrapper,
          {
            backgroundColor: c.inputBackground ?? c.card,
            borderColor: focused ? c.tint : c.border,
          },
        ]}>
        {numerico ? <MaterialIcons name="dialpad" size={18} color={c.textMuted} /> : null}
        <TextInput
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.input, { color: c.text }]}
          placeholder={placeholder}
          keyboardType={numerico ? 'number-pad' : 'default'}
          accessibilityLabel="Mensaje"
          placeholderTextColor={c.textMuted ?? c.textSecondary}
          value={text}
          onChangeText={setText}
          onSubmitEditing={handleSend}
          returnKeyType="send"
          blurOnSubmit={false}
          multiline={false}
          editable={!disabled}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Enviar"
        style={({ pressed }) => [
          styles.sendBtn,
          {
            backgroundColor: canSend ? c.tint : c.borderSubtle,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
        onPress={handleSend}
        disabled={!canSend}>
        <MaterialIcons name="send" size={20} color={canSend ? c.onPrimary : c.textMuted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 14,
    minHeight: 44,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 10,
    maxHeight: 80,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
