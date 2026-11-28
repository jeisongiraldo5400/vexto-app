import { previewCuotas } from '@/admin/sales/adapters/credito.adapter';
import {
  ClienteVentaSection,
  type ModoClienteVenta,
} from '@/admin/sales/components/cliente-venta-section';
import type { CartLine } from '@/admin/sales/components/cart-lines-list';
import {
  PagosMultiSelectSection,
  createInitialPagosLineasMobile,
  lineasToPayload,
  validarPagosLineasMobile,
  type PagoLineaMobile,
} from '@/admin/sales/components/pagos-multi-select-section';
import { SheetFooter, SheetHeader } from '@/admin/sales/components/sheet-header';
import { metodosCuotaInicial } from '@/admin/sales/constants/metodos-pago';
import { SectionCard } from '@/components/ui/design';
import { MaterialIcons } from '@expo/vector-icons';
import type { CrearVentaCreditoPagoLinea } from '@/admin/sales/adapters/credito.adapter';
import { MontoInput } from '@/components/ui/monto-input';
import { formatCurrency } from '@/core/format';
import { parseMonto } from '@/core/utils/money';
import type { Cliente, MetodoPago } from '@/core/types';
import { Colors, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export type CreditoVentaParams = {
  clienteId: string;
  cuotaInicial: number;
  numeroCuotas: number;
  frecuenciaDias: number;
  /** Cobro en contado de la cuota inicial; presente solo si `cuotaInicial > 0`. */
  pagosCuotaInicial?: CrearVentaCreditoPagoLinea[];
};

type Props = {
  visible: boolean;
  /** Métodos de pago de la empresa; la cuota inicial se cobra con ellos. */
  metodos?: MetodoPago[];
  cart: CartLine[];
  almacenId: string | null;
  totalVenta: number;
  onConfirm: (params: CreditoVentaParams) => void;
  onClose: () => void;
  tint: string;
  onPrimary: string;
  loading?: boolean;
};

const SIN_METODOS: MetodoPago[] = [];

export function CreditoVentaModal({
  visible,
  metodos = SIN_METODOS,
  cart,
  almacenId,
  totalVenta,
  onConfirm,
  onClose,
  tint,
  onPrimary,
  loading,
}: Props) {
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme();
  const c = Colors[scheme ?? 'light'];

  const [modoCliente, setModoCliente] = useState<ModoClienteVenta>('existente');
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [cuotaInicial, setCuotaInicial] = useState('0');
  const [numeroCuotas, setNumeroCuotas] = useState('3');
  const [frecuenciaDias, setFrecuenciaDias] = useState('30');
  const [error, setError] = useState<string | null>(null);

  // Cada apertura es una venta nueva: no arrastrar cliente ni cuota de la anterior.
  useEffect(() => {
    if (visible) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setModoCliente('existente');
      setCliente(null);
      setCuotaInicial('0');
      setNumeroCuotas('3');
      setFrecuenciaDias('30');
      setError(null);
    }
  }, [visible]);

  const cuotaInicialNum = parseMonto(cuotaInicial) || 0;
  const metodosCuota = useMemo(() => metodosCuotaInicial(metodos), [metodos]);
  /** Líneas de cobro de la cuota inicial (misma UX que el cobro de una venta). */
  const [lineasCuota, setLineasCuota] = useState<PagoLineaMobile[]>([]);

  // Cada cuota inicial nueva arranca con una línea del método por defecto por el total.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLineasCuota(
      cuotaInicialNum > 0 ? createInitialPagosLineasMobile(metodosCuota, cuotaInicialNum) : [],
    );
  }, [cuotaInicialNum, metodosCuota]);
  const numCuotas = Math.max(1, parseInt(numeroCuotas, 10) || 1);
  const freq = Math.max(1, parseInt(frecuenciaDias, 10) || 30);
  const saldoFinanciado = Math.max(0, totalVenta - cuotaInicialNum);

  const inputColors = { borderColor: c.inputBorder, backgroundColor: c.inputBackground, color: c.text };

  const preview = useMemo(
    () => previewCuotas(totalVenta, cuotaInicialNum, saldoFinanciado > 0 ? numCuotas : 1, freq),
    [totalVenta, cuotaInicialNum, numCuotas, freq, saldoFinanciado],
  );

  function handleConfirm() {
    if (!almacenId) {
      setError('Selecciona un almacén');
      return;
    }
    if (!cliente) {
      setError('Selecciona un cliente');
      return;
    }
    if (cart.length === 0) {
      setError('El carrito está vacío');
      return;
    }
    if (cuotaInicial.trim() && !Number.isFinite(parseMonto(cuotaInicial))) {
      setError('Cuota inicial inválida');
      return;
    }
    if (cuotaInicialNum > totalVenta) {
      setError('La cuota inicial no puede superar el total');
      return;
    }
    // La cuota inicial se cobra en contado: el backend exige método(s) que sumen la cuota
    // y monto recibido en las líneas de efectivo.
    if (cuotaInicialNum > 0) {
      const errPagos = validarPagosLineasMobile(lineasCuota, cuotaInicialNum, metodosCuota);
      if (errPagos) {
        setError(errPagos);
        return;
      }
    }
    setError(null);
    onConfirm({
      clienteId: cliente.id,
      cuotaInicial: cuotaInicialNum,
      numeroCuotas: saldoFinanciado > 0 ? numCuotas : 1,
      frecuenciaDias: freq,
      ...(cuotaInicialNum > 0 ? { pagosCuotaInicial: lineasToPayload(lineasCuota) } : {}),
    });
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: c.background, paddingTop: insets.top }]}>
        <SheetHeader icon="event-note" title="Venta a crédito" subtitle="Crédito propio con cronograma de cuotas" onClose={onClose} />

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={[styles.totalCard, { backgroundColor: tint }]}>
            <Text style={[styles.totalEyebrow, { color: onPrimary }]}>
              Total: {formatCurrency(totalVenta)} · {cart.length} producto(s)
            </Text>
            <Text style={[styles.totalAmount, { color: onPrimary }]}>{formatCurrency(saldoFinanciado)}</Text>
            <Text style={[styles.totalNote, { color: onPrimary }]}>Saldo a financiar</Text>
          </View>

          <View style={[styles.note, { backgroundColor: c.tintMuted }]}>
            <MaterialIcons name="info-outline" size={18} color={tint} />
            <Text style={{ flex: 1, color: c.textSecondary, fontSize: 13, lineHeight: 18 }}>
              Método de pago: crédito propio. La cuota inicial forma parte del cronograma y se cobra en
              contado al registrar la venta.
            </Text>
          </View>

          <ClienteVentaSection
            modo={modoCliente}
            onModo={setModoCliente}
            cliente={cliente}
            onCliente={setCliente}
            metodoPago={{ id: 'credito', nombre: 'Crédito', codigo: 'credito', estado: 'activo' }}
            tint={tint}
            tintMuted={c.tintMuted}
            onPrimary={onPrimary}
          />

          <SectionCard title="Condiciones" icon="tune">
            <View style={{ gap: 6 }}>
              <Text style={[styles.label, { color: c.textSecondary }]}>Cuota inicial</Text>
              <MontoInput
                value={cuotaInicial}
                onChangeText={setCuotaInicial}
                placeholder="Primera cuota del cronograma (opcional)"
                placeholderTextColor={c.textMuted}
                style={[styles.input, inputColors]}
              />
            </View>

            {cuotaInicialNum > 0 ? (
              <View style={{ gap: 8 }}>
                <Text style={[styles.label, { color: c.text }]}>Cobro de la cuota inicial</Text>
                <PagosMultiSelectSection
                  metodos={metodosCuota}
                  lineas={lineasCuota}
                  totalObjetivo={cuotaInicialNum}
                  onLineasChange={setLineasCuota}
                  tint={tint}
                  c={c}
                  totalLabel="Cuota inicial"
                />
              </View>
            ) : null}

            <View style={styles.twoCols}>
              <View style={styles.col}>
                <Text style={[styles.label, { color: c.textSecondary }]}>Número de cuotas</Text>
                <TextInput
                  value={numeroCuotas}
                  onChangeText={setNumeroCuotas}
                  keyboardType="number-pad"
                  editable={saldoFinanciado > 0}
                  style={[styles.input, inputColors, saldoFinanciado > 0 ? null : styles.inputOff]}
                />
              </View>
              <View style={styles.col}>
                <Text style={[styles.label, { color: c.textSecondary }]}>Frecuencia (días)</Text>
                <TextInput
                  value={frecuenciaDias}
                  onChangeText={setFrecuenciaDias}
                  keyboardType="number-pad"
                  editable={saldoFinanciado > 0}
                  style={[styles.input, inputColors, saldoFinanciado > 0 ? null : styles.inputOff]}
                />
              </View>
            </View>
          </SectionCard>

          <SectionCard title="Cronograma" icon="calendar-today">
            <View>
              {preview.map((cu, i) => (
                <View
                  key={cu.numero}
                  style={[styles.previewRow, { borderTopColor: c.borderSubtle, borderTopWidth: i === 0 ? 0 : StyleSheet.hairlineWidth }]}>
                  <View style={[styles.cuotaNum, { backgroundColor: cu.numero === 0 ? tint : c.tintMuted }]}>
                    <Text style={{ color: cu.numero === 0 ? onPrimary : tint, fontSize: 12, fontWeight: '800' }}>
                      {cu.numero === 0 ? 'In' : String(cu.numero)}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.text, fontWeight: '700' }}>
                      {cu.numero === 0 ? 'Inicial' : `Cuota ${cu.numero}`}
                    </Text>
                    <Text style={{ color: c.textMuted, fontSize: 12 }}>{cu.fecha}</Text>
                  </View>
                  <Text style={{ color: c.text, fontWeight: '800' }}>{formatCurrency(cu.monto)}</Text>
                </View>
              ))}
            </View>
          </SectionCard>

          {error ? (
            <View style={[styles.errBox, { backgroundColor: c.error + '14', borderColor: c.error + '40' }]}>
              <MaterialIcons name="error-outline" size={18} color={c.error} />
              <Text style={{ flex: 1, color: c.error, fontWeight: '600' }}>{error}</Text>
            </View>
          ) : null}
        </ScrollView>

        <SheetFooter
          bottomInset={insets.bottom}
          label={loading ? 'Procesando…' : 'Confirmar crédito'}
          onPress={handleConfirm}
          disabled={loading}
          tint={tint}
          onPrimary={onPrimary}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl, gap: Spacing.md },
  totalCard: { borderRadius: Radius.xl, padding: Spacing.lg, gap: 2 },
  totalEyebrow: { fontSize: 13, fontWeight: '600', opacity: 0.85 },
  totalAmount: { fontSize: 30, fontWeight: '800', letterSpacing: -0.6, marginTop: 4 },
  totalNote: { fontSize: 13, opacity: 0.85 },
  note: { flexDirection: 'row', gap: 8, borderRadius: Radius.md, padding: Spacing.md },
  label: { fontSize: 13, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: TouchTarget + 2,
    fontSize: 16,
  },
  inputOff: { opacity: 0.5 },
  twoCols: { flexDirection: 'row', gap: Spacing.md },
  col: { flex: 1, gap: 6 },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  cuotaNum: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  errBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
});
