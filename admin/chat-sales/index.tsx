import { BurbujaFlujo } from '@/admin/chat-sales/components/burbuja-flujo';
import { ChatHeader } from '@/admin/chat-sales/components/chat-header';
import { ChatInputBar } from '@/admin/chat-sales/components/chat-input-bar';
import { opcionesActivas, placeholderPara } from '@/admin/chat-sales/flujo/flujo-venta';
import { useFlujoVenta } from '@/admin/chat-sales/hooks/use-flujo-venta';
import { useChatStore } from '@/admin/chat-sales/store/chat-store';
import { EmptyState } from '@/components/ui/design';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useKeyboardHeight } from '@/hooks/use-keyboard-height';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { useCallback, useEffect, useRef } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const PASOS_NUMERICOS = new Set(['cantidad', 'precio', 'precio_manual', 'recibido']);

/**
 * Venta por chat guiada, sin inteligencia artificial ni voz: el asistente pregunta paso a paso
 * (producto, cantidad, precio, cliente, pago) y el vendedor responde con botones o escribiendo.
 */
export default function ChatVentaScreen() {
  const insets = useSafeAreaInsets();
  // La barra de pestañas flota sobre el contenido: la entrada de texto va por encima de ella.
  const tabBarSpace = useTabBarSpace(4);
  const scheme = useColorScheme();
  const c = Colors[scheme ?? 'light'];
  const clearChat = useChatStore((s) => s.clearChat);
  const { estado, enviar, cargando, errorCarga, ocupado } = useFlujoVenta();
  const listRef = useRef<FlatList>(null);

  const scrollToEnd = useCallback(() => {
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  }, []);
  const keyboardHeight = useKeyboardHeight(scrollToEnd);
  const keyboardOpen = keyboardHeight > 0;
  // Con el teclado abierto la barra de pestañas se oculta (tabBarHideOnKeyboard).
  const bottomSpacerHeight = keyboardOpen ? Math.max(keyboardHeight - insets.bottom + 4, 0) : tabBarSpace;

  useEffect(scrollToEnd, [estado.mensajes.length, scrollToEnd]);

  const activo = opcionesActivas(estado);

  return (
    <View style={[styles.screen, { backgroundColor: c.background }]}>
      <ChatHeader c={c} showClear={estado.mensajes.length > 1} onClear={clearChat} />
      <View style={styles.body}>
        {cargando ? (
          <View style={styles.centro}>
            <ActivityIndicator color={c.tint} />
          </View>
        ) : errorCarga ? (
          <View style={styles.centro}>
            <EmptyState
              icon="cloud-off"
              title="No se pudo iniciar la venta"
              subtitle="No se pudieron cargar los almacenes o métodos de pago. Revisa tu conexión."
            />
          </View>
        ) : (
          <FlatList
            ref={listRef}
            style={styles.lista}
            data={estado.mensajes}
            keyExtractor={(m) => m.id}
            renderItem={({ item }) => (
              <BurbujaFlujo
                mensaje={item}
                activo={!ocupado && activo?.id === item.id}
                onOpcion={(accion) => enviar({ tipo: 'opcion', accion })}
              />
            )}
            contentContainerStyle={{ paddingTop: 12, paddingBottom: 16 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          />
        )}
        {ocupado && (
          <View style={[styles.cargando, { bottom: bottomSpacerHeight + 68, backgroundColor: c.card, borderColor: c.cardBorder }]}>
            <ActivityIndicator size="small" color={c.tint} />
          </View>
        )}
        <ChatInputBar
          onSend={(texto) => enviar({ tipo: 'texto', texto })}
          disabled={cargando || ocupado || estado.paso === 'almacen'}
          placeholder={placeholderPara(estado.paso)}
          numerico={PASOS_NUMERICOS.has(estado.paso)}
        />
        <View style={{ height: bottomSpacerHeight }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { flex: 1 },
  lista: { flex: 1 },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  cargando: {
    position: 'absolute',
    alignSelf: 'center',
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
