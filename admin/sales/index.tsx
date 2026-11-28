import { useCajaStatus } from '@/admin/cash-register/hooks';
import { BarcodeScannerModal } from '@/admin/sales/components/barcode-scanner-modal';
import {
  ClienteVentaSection,
  type ModoClienteVenta,
} from '@/admin/sales/components/cliente-venta-section';
import { CajaStatusBanner } from '@/admin/sales/components/caja-status-banner';
import { CartLinesList, type CartLine } from '@/admin/sales/components/cart-lines-list';
import { ProductoBuscador } from '@/admin/sales/components/producto-buscador';
import { QuantityNumpadModal } from '@/admin/sales/components/quantity-numpad-modal';
import { VentaFooter } from '@/admin/sales/components/venta-footer';
import { VentaSuccessModal } from '@/admin/sales/components/venta-success-modal';
import { WarehousePaymentPicker } from '@/admin/sales/components/warehouse-payment-picker';
import {
  PagosVentaModal,
  lineasToPayload,
  type PagoLineaMobile,
} from '@/admin/sales/components/pagos-venta-modal';
import {
  CreditoVentaModal,
  type CreditoVentaParams,
} from '@/admin/sales/components/credito-venta-modal';
import { useCreateCreditoVentaMutation } from '@/admin/sales/hooks/use-create-credito-venta-mutation';
import { useAlmacenesQuery } from '@/admin/sales/hooks/use-almacenes-query';
import { useCreateVentaMutation } from '@/admin/sales/hooks/use-create-venta-mutation';
import { useMetodosPagoQuery } from '@/admin/sales/hooks/use-metodos-pago-query';
import { useResolveProductoBarcodeMutation } from '@/admin/sales/hooks/use-resolve-producto-barcode-mutation';
import { useStockProductoQuery } from '@/admin/sales/hooks/use-stock-producto-query';
import { Colors } from '@/constants/theme';
import {
  CAJA_NO_ABIERTA_MENSAJE,
  handleCajaNoAbierta,
  promptAbrirCaja,
} from '@/core/caja/caja-guard';
import { invalidateAfterVenta } from '@/core/query/invalidate-after-venta';
import { ApiError } from '@/core/http/api';
import type { Cliente, Producto, VentaResponse } from '@/core/types';
import { getAlmacenPredeterminado } from '@/core/utils/almacen';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useKeyboardHeight } from '@/hooks/use-keyboard-height';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import * as Haptics from 'expo-haptics';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function VentaScreen() {
  const insets = useSafeAreaInsets();
  // El pie (total y botones) debe quedar por encima de la barra de pestañas flotante.
  const tabBarSpace = useTabBarSpace(4);
  const scheme = useColorScheme();
  const c = Colors[scheme ?? 'light'];
  const queryClient = useQueryClient();

  const almacenesQ = useAlmacenesQuery();
  const metodosQ = useMetodosPagoQuery();
  const resolveBarcode = useResolveProductoBarcodeMutation();
  const createVenta = useCreateVentaMutation();
  const createCreditoVenta = useCreateCreditoVentaMutation();
  const caja = useCajaStatus();

  const almacenes = useMemo(() => (almacenesQ.data ?? []).filter((x) => x.activo), [almacenesQ.data]);
  const metodos = useMemo(() => {
    const m = metodosQ.data ?? [];
    const activos = m.filter((x) => x.estado !== 'inactivo');
    return activos.length ? activos : m;
  }, [metodosQ.data]);

  const [almacenId, setAlmacenId] = useState<string | null>(null);
  const [pagosModalOpen, setPagosModalOpen] = useState(false);
  const [creditoModalOpen, setCreditoModalOpen] = useState(false);
  const hasInitializedMeta = useRef(false);

  useLayoutEffect(() => {
    if (hasInitializedMeta.current) return;
    if (almacenes.length >= 1 && !almacenId) {
      const predeterminado = getAlmacenPredeterminado(almacenes);
      // Elige el almacén predeterminado una sola vez, cuando llegan los almacenes.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (predeterminado) setAlmacenId(predeterminado.id);
    }
    if (almacenes.length > 0 && almacenId) {
      hasInitializedMeta.current = true;
    }
  }, [almacenes, almacenId]);

  const [modoCliente, setModoCliente] = useState<ModoClienteVenta>('ninguno');
  const [clienteVenta, setClienteVenta] = useState<Cliente | null>(null);

  const [cart, setCart] = useState<CartLine[]>([]);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanFeedback, setScanFeedback] = useState<string | null>(null);

  const [success, setSuccess] = useState<VentaResponse | null>(null);
  const [submitErr, setSubmitErr] = useState<string | null>(null);
  const [qtyModalProduct, setQtyModalProduct] = useState<Producto | null>(null);
  const keyboardHeight = useKeyboardHeight();

  const stockQ = useStockProductoQuery(qtyModalProduct?.id ?? null, almacenId);
  const stockDisponible: number | null = stockQ.isSuccess
    ? stockQ.data.cantidadDisponible
    : stockQ.isError
      ? 0
      : null;

  const loadMeta = almacenesQ.isLoading || metodosQ.isLoading;
  const metaErr =
    almacenesQ.isError || metodosQ.isError
      ? 'No se pudieron cargar almacén o métodos de pago. Revisa la conexión.'
      : null;

  const openQuantityModal = useCallback((producto: Producto) => {
    setScannerOpen(false);
    setQtyModalProduct(producto);
  }, []);

  const confirmQuantity = useCallback(
    (producto: Producto, qty: number) => {
      setCart((prev) => {
        const i = prev.findIndex((l) => l.producto.id === producto.id);
        const stock = stockQ.isSuccess ? stockQ.data.cantidadDisponible : null;
        if (i === -1) return [...prev, { producto, cantidad: qty, stockDisponible: stock }];
        const next = [...prev];
        next[i] = { ...next[i], cantidad: qty, stockDisponible: stock };
        return next;
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setQtyModalProduct(null);
    },
    [stockQ],
  );

  const setQty = (productoId: string, qty: number) => {
    if (qty < 1) {
      setCart((p) => p.filter((l) => l.producto.id !== productoId));
      return;
    }
    setCart((p) =>
      p.map((l) => {
        if (l.producto.id !== productoId) return l;
        const capped =
          l.stockDisponible !== null ? Math.min(qty, l.stockDisponible) : qty;
        return { ...l, cantidad: capped };
      }),
    );
  };

  const onBarcodeFromScanner = useCallback(
    (code: string) => {
      void (async () => {
        setScanFeedback(null);
        try {
          const p = await resolveBarcode.mutateAsync(code);
          openQuantityModal(p);
        } catch {
          setScanFeedback('Producto no encontrado. Revisa el código o el catálogo.');
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
      })();
    },
    [openQuantityModal, resolveBarcode],
  );

  const totalEstimado = useMemo(
    () => cart.reduce((s, l) => s + l.producto.precioVenta * l.cantidad, 0),
    [cart],
  );

  // Con el teclado abierto (buscando un producto) el pie se oculta: así el buscador y sus
  // resultados quedan a la vista. Al cerrarse vuelve sobre la barra de pestañas.
  const keyboardOpen = keyboardHeight > 0;
  const unidades = useMemo(() => cart.reduce((n, l) => n + l.cantidad, 0), [cart]);

  function abrirCobro() {
    setSubmitErr(null);
    if (!almacenId) {
      setSubmitErr('Elige un almacén.');
      return;
    }
    if (cart.length === 0) {
      setSubmitErr('Agrega al menos un producto al carrito.');
      return;
    }
    // Con el módulo caja, cobrar exige la caja abierta de quien cobra.
    if (caja.bloqueaCobro) {
      setSubmitErr(CAJA_NO_ABIERTA_MENSAJE);
      promptAbrirCaja();
      return;
    }
    setPagosModalOpen(true);
  }

  function abrirCredito() {
    setSubmitErr(null);
    if (!almacenId) {
      setSubmitErr('Elige un almacén.');
      return;
    }
    if (cart.length === 0) {
      setSubmitErr('Agrega al menos un producto al carrito.');
      return;
    }
    setCreditoModalOpen(true);
  }

  async function confirmarVentaConPagos(lineas: PagoLineaMobile[]) {
    setSubmitErr(null);
    if (!almacenId) return;

    const pagos = lineasToPayload(lineas);

    try {
      const v = await createVenta.mutateAsync({
        almacenId,
        pagos,
        metodoPagoId: pagos[0]?.metodoPagoId,
        items: cart.map((l) => ({ productoId: l.producto.id, cantidad: l.cantidad })),
        ...(clienteVenta ? { clienteId: clienteVenta.id } : {}),
      });
      invalidateAfterVenta(queryClient);
      setSuccess(v);
      setCart([]);
      setClienteVenta(null);
      setModoCliente('ninguno');
      setPagosModalOpen(false);
    } catch (e) {
      if (handleCajaNoAbierta(e, queryClient)) {
        // El aviso lleva a la caja: se cierra el cobro para no navegar detrás del modal.
        setPagosModalOpen(false);
        setSubmitErr(CAJA_NO_ABIERTA_MENSAJE);
        return;
      }
      const msg = e instanceof ApiError ? e.message : 'No se pudo registrar la venta.';
      setSubmitErr(msg);
    }
  }

  async function confirmarVentaCredito(params: CreditoVentaParams) {
    setSubmitErr(null);
    if (!almacenId) return;

    try {
      const result = await createCreditoVenta.mutateAsync({
        almacenId,
        clienteId: params.clienteId,
        items: cart.map((l) => ({ productoId: l.producto.id, cantidad: l.cantidad })),
        cuotaInicial: params.cuotaInicial,
        numeroCuotas: params.numeroCuotas,
        frecuenciaDias: params.frecuenciaDias,
        ...(params.pagosCuotaInicial?.length
          ? { pagosCuotaInicial: params.pagosCuotaInicial }
          : {}),
      });
      invalidateAfterVenta(queryClient);
      setSuccess({
        id: result.ventaId,
        numeroFactura: result.numeroFactura,
        items: [],
        total: result.total,
      });
      setCart([]);
      setClienteVenta(null);
      setModoCliente('ninguno');
      setCreditoModalOpen(false);
    } catch (e) {
      if (handleCajaNoAbierta(e, queryClient)) {
        setCreditoModalOpen(false);
        setSubmitErr(CAJA_NO_ABIERTA_MENSAJE);
        return;
      }
      const msg = e instanceof ApiError ? e.message : 'No se pudo registrar la venta a crédito.';
      setSubmitErr(msg);
    }
  }

  function openScanner() {
    setScanFeedback(null);
    if (Platform.OS === 'web') {
      setScanFeedback('En web no hay cámara disponible.');
      setScannerOpen(true);
      return;
    }
    setScannerOpen(true);
  }

  if (loadMeta) {
    return (
      <View style={[styles.center, { paddingTop: insets.top, backgroundColor: c.background }]}>
        <ActivityIndicator size="large" color={c.tint} />
        <Text style={[styles.muted, { color: c.textSecondary }]}>Cargando…</Text>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: c.background }]}>
      <View style={styles.body}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          // iOS: deja desplazar el contenido por encima del teclado (sin levantar el pie).
          automaticallyAdjustKeyboardInsets
          showsVerticalScrollIndicator={false}>
          <CajaStatusBanner status={caja} />
          {metaErr ? (
            <View style={[styles.warnBox, { backgroundColor: c.warning + '1A', borderColor: c.warning + '55' }]}>
              <Text style={[styles.warn, { color: c.warning }]}>{metaErr}</Text>
            </View>
          ) : null}

          <ProductoBuscador onSeleccionar={openQuantityModal} onEscanear={openScanner} />

          <CartLinesList cart={cart} onChangeQty={setQty} />

          <ClienteVentaSection
            modo={modoCliente}
            onModo={setModoCliente}
            cliente={clienteVenta}
            onCliente={setClienteVenta}
            metodoPago={null}
            tint={c.tint}
            tintMuted={c.tintMuted}
            onPrimary={c.onPrimary}
          />

          <WarehousePaymentPicker
            almacenes={almacenes}
            almacenId={almacenId}
            hideMetodo
            tint={c.tint}
            tintMuted={c.tintMuted}
            onAlmacen={setAlmacenId}
          />
        </ScrollView>

        {keyboardOpen ? null : (
          <VentaFooter
            c={c}
            bottomInset={tabBarSpace}
            total={totalEstimado}
            unidades={unidades}
            submitErr={submitErr}
            ventaPending={createVenta.isPending}
            creditoPending={createCreditoVenta.isPending}
            onCobrar={abrirCobro}
            onCredito={abrirCredito}
          />
        )}
      </View>

      <PagosVentaModal
        visible={pagosModalOpen}
        metodos={metodos}
        totalVenta={totalEstimado}
        almacenId={almacenId}
        almacenes={almacenes}
        initialAlmacenId={almacenId}
        onAlmacenChange={setAlmacenId}
        onConfirm={(lineas) => void confirmarVentaConPagos(lineas)}
        onClose={() => setPagosModalOpen(false)}
        tint={c.tint}
        onPrimary={c.onPrimary}
      />

      <CreditoVentaModal
        visible={creditoModalOpen}
        metodos={metodos}
        cart={cart}
        almacenId={almacenId}
        totalVenta={totalEstimado}
        onConfirm={(p) => void confirmarVentaCredito(p)}
        onClose={() => setCreditoModalOpen(false)}
        tint={c.tint}
        onPrimary={c.onPrimary}
        loading={createCreditoVenta.isPending}
      />

      <BarcodeScannerModal
        visible={scannerOpen}
        tint={c.tint}
        feedback={scanFeedback}
        onClose={() => setScannerOpen(false)}
        onClearFeedback={() => setScanFeedback(null)}
        onCode={onBarcodeFromScanner}
      />

      <VentaSuccessModal
        visible={!!success}
        venta={success}
        tint={c.tint}
        onPrimary={c.onPrimary}
        onClose={() => setSuccess(null)}
      />

      <QuantityNumpadModal
        visible={qtyModalProduct !== null}
        product={qtyModalProduct}
        stockDisponible={stockDisponible}
        onConfirm={(qty) => {
          if (qtyModalProduct) confirmQuantity(qtyModalProduct, qty);
        }}
        onCancel={() => setQtyModalProduct(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 24, gap: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  muted: { fontSize: 16, paddingVertical: 8 },
  warnBox: { borderWidth: 1, borderRadius: 12, padding: 12 },
  warn: { fontSize: 14, fontWeight: '600', lineHeight: 20 },
});
