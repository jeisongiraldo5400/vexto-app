import type { AccionOpcion, MensajeChat } from '@/admin/chat-sales/flujo/flujo-venta';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  mensaje: MensajeChat;
  /** Solo el último mensaje del bot tiene los botones activos. */
  activo: boolean;
  onOpcion: (accion: AccionOpcion) => void;
};

/** Burbuja estilo WhatsApp: el bot a la izquierda con sus botones, el vendedor a la derecha. */
export function BurbujaFlujo({ mensaje, activo, onOpcion }: Props) {
  const scheme = useColorScheme();
  const c = Colors[scheme ?? 'light'];
  const mio = mensaje.de === 'yo';
  const fondo = mio ? c.tint : mensaje.exito ? c.tintMuted : c.card;
  const colorTexto = mio ? c.onPrimary : mensaje.error ? c.error : c.text;
  const borde = mensaje.error ? c.error : mensaje.exito ? c.success : c.border;

  return (
    <View style={[styles.fila, mio ? styles.derecha : styles.izquierda]}>
      <View
        style={[
          styles.burbuja,
          {
            backgroundColor: fondo,
            borderBottomRightRadius: mio ? 6 : 18,
            borderBottomLeftRadius: mio ? 18 : 6,
            borderColor: borde,
            borderWidth: mio ? 0 : mensaje.error || mensaje.exito ? 1 : StyleSheet.hairlineWidth,
          },
        ]}>
        <Text style={[styles.texto, { color: colorTexto }]}>{mensaje.texto}</Text>
      </View>
      {!mio && mensaje.opciones?.length ? (
        <View style={styles.opciones}>
          {mensaje.opciones.map((o, i) => (
            <Pressable
              key={`${mensaje.id}-${i}`}
              accessibilityRole="button"
              accessibilityLabel={o.etiqueta}
              disabled={!activo}
              onPress={() => onOpcion(o.accion)}
              style={({ pressed }) => [
                styles.opcion,
                {
                  borderColor: activo ? c.tint : c.border,
                  backgroundColor: pressed ? c.tint : c.backgroundPaper,
                  opacity: activo ? 1 : 0.45,
                },
              ]}>
              {({ pressed }) => (
                <>
                  <Text style={[styles.opcionTexto, { color: pressed ? c.onPrimary : c.tint }]} numberOfLines={2}>
                    {o.etiqueta}
                  </Text>
                  {o.detalle ? (
                    <Text style={[styles.opcionDetalle, { color: pressed ? c.onPrimary : c.textSecondary }]}>
                      {o.detalle}
                    </Text>
                  ) : null}
                </>
              )}
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { paddingHorizontal: 12, marginVertical: 4, maxWidth: '100%' },
  izquierda: { alignItems: 'flex-start' },
  derecha: { alignItems: 'flex-end' },
  burbuja: {
    maxWidth: '85%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  texto: { fontSize: 15, lineHeight: 21 },
  opciones: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8, maxWidth: '92%' },
  opcion: {
    borderWidth: 1.5,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minWidth: 44,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  opcionTexto: { fontSize: 14, fontWeight: '600' },
  opcionDetalle: { fontSize: 12, marginTop: 1 },
});
