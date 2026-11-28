import { esMetodoEfectivo } from '@/admin/sales/constants/metodos-pago';
import { MontoInput } from '@/components/ui/monto-input';
import { formatCurrency } from '@/core/format';
import type { MetodoPago } from '@/core/types';
import { formatMontoInput, parseMonto } from '@/core/utils/money';
import { MaterialIcons } from '@expo/vector-icons';
import { useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

/** Monto escrito (es-CO) → número; vacío o inválido cuenta como 0. */
const montoOCero = (text: string) => parseMonto(text) || 0;


/** Id único para una línea de pago restaurada (fuera del componente: no es parte del render). */
function nuevoIdLinea(): string {
  return `${Date.now()}-${Math.random()}`;
}

export type PagoLineaMobile = {
  id: string;
  metodoPagoId: string;
  monto: string;
  montoRecibido: string;
};

type ThemeColors = {
  text: string;
  textSecondary: string;
  border: string;
  card: string;
  background: string;
  success: string;
  error: string;
  warning: string;
};

type Props = {
  metodos: MetodoPago[];
  lineas: PagoLineaMobile[];
  totalObjetivo: number;
  onLineasChange: (lineas: PagoLineaMobile[]) => void;
  tint: string;
  c: ThemeColors;
  totalLabel?: string;
};

export function createPagoLinea(metodoPagoId: string, monto = ''): PagoLineaMobile {
  return {
    id: `${Date.now()}-${Math.random()}`,
    metodoPagoId,
    monto,
    montoRecibido: '',
  };
}

export function findDefaultMetodoId(metodos: MetodoPago[]): string {
  const efectivo = metodos.find((m) => esMetodoEfectivo(m));
  return efectivo?.id ?? metodos[0]?.id ?? '';
}

export function createInitialPagosLineasMobile(
  metodos: MetodoPago[],
  total: number,
): PagoLineaMobile[] {
  const defaultId = findDefaultMetodoId(metodos);
  if (!defaultId) return [];
  return [createPagoLinea(defaultId, formatMontoInput(total))];
}

export function validarPagosLineasMobile(
  lineas: PagoLineaMobile[],
  totalObjetivo: number,
  metodos: MetodoPago[],
): string | null {
  if (lineas.length === 0) return 'Selecciona al menos un método de pago';

  const suma = lineas.reduce((acc, l) => acc + montoOCero(l.monto), 0);
  if (Math.abs(suma - totalObjetivo) > 0.01) {
    return `La suma (${formatCurrency(suma)}) debe ser ${formatCurrency(totalObjetivo)}`;
  }

  for (const l of lineas) {
    const m = metodos.find((mp) => mp.id === l.metodoPagoId);
    const monto = montoOCero(l.monto);
    if (monto <= 0) return 'Cada línea debe tener un monto mayor a 0';
    if (esMetodoEfectivo(m)) {
      const rec = parseMonto(l.montoRecibido);
      if (Number.isNaN(rec) || rec < monto) {
        return 'Indica el monto recibido en efectivo (≥ monto aplicado)';
      }
    }
  }

  return null;
}

export function lineasToPayload(
  lineas: PagoLineaMobile[],
): { metodoPagoId: string; monto: number; montoRecibido?: number }[] {
  return lineas.map((l) => {
    const monto = montoOCero(l.monto);
    const rec = parseMonto(l.montoRecibido);
    return {
      metodoPagoId: l.metodoPagoId,
      monto,
      ...(rec > 0 ? { montoRecibido: rec } : {}),
    };
  });
}

export function PagosMultiSelectSection({
  metodos,
  lineas,
  totalObjetivo,
  onLineasChange,
  tint,
  c,
  totalLabel = 'Total',
}: Props) {
  const lineasCacheRef = useRef<Map<string, PagoLineaMobile>>(new Map());

  const suma = lineas.reduce((acc, l) => acc + montoOCero(l.monto), 0);
  const restante = Math.max(0, totalObjetivo - suma);
  const selectedIds = new Set(lineas.map((l) => l.metodoPagoId));

  function updateLinea(id: string, patch: Partial<PagoLineaMobile>) {
    onLineasChange(lineas.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }

  function toggleMetodo(metodo: MetodoPago) {
    if (selectedIds.has(metodo.id)) {
      const linea = lineas.find((l) => l.metodoPagoId === metodo.id);
      if (linea) lineasCacheRef.current.set(metodo.id, linea);
      onLineasChange(lineas.filter((l) => l.metodoPagoId !== metodo.id));
      return;
    }

    const cached = lineasCacheRef.current.get(metodo.id);
    if (cached) {
      lineasCacheRef.current.delete(metodo.id);
      onLineasChange([...lineas, { ...cached, id: nuevoIdLinea() }]);
      return;
    }

    const esPrimero = lineas.length === 0;
    onLineasChange([
      ...lineas,
      createPagoLinea(
        metodo.id,
        esPrimero
          ? formatMontoInput(totalObjetivo)
          : restante > 0
            ? formatMontoInput(restante)
            : '',
      ),
    ]);
  }

  const cuadra = restante <= 0.01;

  return (
    <View style={{ gap: 12 }}>
      <View style={[styles.summary, { borderColor: c.border, backgroundColor: c.card }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.summaryLabel, { color: c.textSecondary }]}>
            {/* El espacio final hace que el lector de pantalla lea "Total: $X" junto con el valor. */}
            {`${totalLabel}: `}
          </Text>
          <Text style={[styles.summaryValue, { color: c.text }]}>{formatCurrency(totalObjetivo)}</Text>
        </View>
        <View
          style={[
            styles.restantePill,
            { backgroundColor: (cuadra ? c.success : c.warning) + '1F' },
          ]}>
          <MaterialIcons name={cuadra ? 'check-circle' : 'pending'} size={14} color={cuadra ? c.success : c.warning} />
          <Text style={{ color: cuadra ? c.success : c.warning, fontWeight: '700', fontSize: 13 }}>
            Restante: {formatCurrency(restante)}
          </Text>
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Text style={[styles.label, { color: c.text }]}>Métodos de pago</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {metodos.map((m) => {
            const selected = selectedIds.has(m.id);
            return (
              <Pressable
                key={m.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => toggleMetodo(m)}
                style={[
                  styles.chip,
                  {
                    borderColor: selected ? tint : c.border,
                    backgroundColor: selected ? `${tint}1F` : c.card,
                  },
                ]}>
                <MaterialIcons
                  name={selected ? 'check-circle' : esMetodoEfectivo(m) ? 'payments' : 'account-balance-wallet'}
                  size={16}
                  color={selected ? tint : c.textSecondary}
                />
                <Text style={{ color: c.text, fontSize: 14, fontWeight: selected ? '700' : '500' }}>{m.nombre}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {lineas.length === 0 ? (
        <Text style={{ color: c.textSecondary }}>Selecciona al menos un método de pago.</Text>
      ) : null}

      {lineas.map((linea) => {
        const metodo = metodos.find((m) => m.id === linea.metodoPagoId);
        const esCash = esMetodoEfectivo(metodo);
        const monto = montoOCero(linea.monto);
        const recibido = montoOCero(linea.montoRecibido);
        const vuelto = esCash && recibido >= monto ? recibido - monto : null;

        return (
          <View key={linea.id} style={[styles.linea, { borderColor: c.border, backgroundColor: c.card }]}>
            <View style={styles.lineaHeader}>
              <MaterialIcons name={esCash ? 'payments' : 'account-balance-wallet'} size={18} color={tint} />
              <Text style={{ color: c.text, fontWeight: '700', fontSize: 15 }}>{metodo?.nombre ?? 'Método'}</Text>
            </View>

            <View style={esCash ? styles.inputsRow : undefined}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, styles.fieldLabel, { color: c.textSecondary }]}>Monto</Text>
                <MontoInput
                  value={linea.monto}
                  onChangeText={(v) => updateLinea(linea.id, { monto: v })}
                  style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.background }]}
                  placeholder="0"
                  placeholderTextColor={c.textSecondary}
                />
              </View>

              {esCash ? (
                <View style={{ flex: 1 }}>
                  <Text style={[styles.label, styles.fieldLabel, { color: c.textSecondary }]}>Recibido</Text>
                  <MontoInput
                    value={linea.montoRecibido}
                    onChangeText={(v) => updateLinea(linea.id, { montoRecibido: v })}
                    style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.background }]}
                    placeholder="0"
                    placeholderTextColor={c.textSecondary}
                  />
                </View>
              ) : null}
            </View>
            {vuelto != null ? (
              <View style={[styles.vuelto, { backgroundColor: c.success + '1A' }]}>
                <Text style={{ color: c.success, fontWeight: '800', fontSize: 15 }}>
                  Vuelto: {formatCurrency(vuelto)}
                </Text>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    padding: 14,
  },
  summaryLabel: { fontSize: 12, fontWeight: '600' },
  summaryValue: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  restantePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  label: { fontSize: 13, fontWeight: '700' },
  fieldLabel: { fontWeight: '600', marginBottom: 4 },
  chipRow: { gap: 8, paddingRight: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    borderWidth: 1.5,
    borderRadius: 999,
    paddingHorizontal: 14,
  },
  linea: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  lineaHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  inputsRow: { flexDirection: 'row', gap: 10 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 46,
    fontSize: 17,
    fontWeight: '600',
  },
  vuelto: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
});
