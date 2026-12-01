import { SwitchRow } from "@/admin/cash-register/components/switch-row";
import { Divider, InfoRow, SectionCard } from "@/components/ui/design";
import { ActionButton, Chips, Field, Line, QueryState, Screen, Title } from "@/components/ui/kit";
import { formatCurrency, formatNumber } from "@/core/format";
import { ApiError } from "@/core/http/api-error";
import { toLocalYmd } from "@/core/utils/date";
import { type Href, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert } from "react-native";

import type { ProductoCoincidencia } from "../adapters";
import { AlmacenSelector } from "../components/almacen-selector";
import { useAlmacenInventario } from "../hooks";
import {
  agregarProducto,
  construirPayload,
  nuevaLinea,
  precargarCosto,
  totalesEntrada,
  validarEntrada,
  type LineaEntrada,
  type Proveedor,
} from "./adapters";
import { LineaEntradaCard } from "./components/linea-entrada-card";
import { ProductoBuscador } from "./components/producto-buscador";
import { ProveedorPicker } from "./components/proveedor-picker";
import {
  useCostoProductoFetcher,
  useCrearEntradaMutation,
  useEntradasPermisos,
  useMetodosCompra,
} from "./hooks";

type Params = { productoId?: string; nombre?: string; codigo?: string; almacenId?: string };

/**
 * Entrada de mercancía (recepción): proveedor, factura, fecha y varios productos con su
 * costo. Opcionalmente actualiza el precio de compra y registra la compra en Finanzas.
 */
export function EntradaNuevaScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<Params>();
  const permisos = useEntradasPermisos();
  const alm = useAlmacenInventario();
  const fetchCosto = useCostoProductoFetcher();
  const mutation = useCrearEntradaMutation();

  const [proveedor, setProveedor] = useState<Proveedor | null>(null);
  const [almacenElegido, setAlmacen] = useState<string | null>(null);
  const [numeroFactura, setFactura] = useState("");
  const [fechaDocumento, setFecha] = useState(() => toLocalYmd());
  const [observaciones, setObservaciones] = useState("");
  const [lineas, setLineas] = useState<LineaEntrada[]>(() =>
    params.productoId
      ? [nuevaLinea({ id: params.productoId, nombre: params.nombre ?? "Producto", codigo: params.codigo ?? null, codigoBarras: null })]
      : [],
  );
  const [aviso, setAviso] = useState<string | null>(null);
  const [actualizarCostos, setActualizarCostos] = useState(true);
  const [registrarCompra, setRegistrarCompra] = useState(false);
  const [metodoPagoId, setMetodo] = useState<string | null>(null);
  const metodos = useMetodosCompra(permisos.compras && registrarCompra);

  const precargar = (productoId: string) => {
    if (!permisos.costos) return;
    fetchCosto(productoId)
      .then((costo) => setLineas((ls) => precargarCosto(ls, productoId, costo)))
      .catch(() => {
        // Sin precio de compra: el usuario lo escribe.
      });
  };

  // Producto que llega desde la pantalla de stock: precarga su costo una vez.
  useEffect(() => {
    if (params.productoId) precargar(params.productoId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!permisos.crear)
    return (
      <Screen>
        <Title>Nueva entrada</Title>
        <Line tone="secondary">No tienes permiso para registrar entradas (inventario:crear).</Line>
      </Screen>
    );

  const enLista = (id?: string | null) => !!id && alm.almacenes.some((a) => a.id === id);
  const almacenId = enLista(almacenElegido)
    ? almacenElegido
    : enLista(params.almacenId)
      ? params.almacenId!
      : alm.almacenId;
  const almacenNombre = alm.almacenes.find((a) => a.id === almacenId)?.nombre ?? "el almacén";
  const metodoValido = metodos.metodos.some((m) => m.id === metodoPagoId) ? metodoPagoId : null;
  const compra = permisos.compras && registrarCompra;

  const form = {
    almacenId,
    proveedorId: proveedor?.id ?? null,
    numeroFactura,
    fechaDocumento,
    observaciones,
    lineas,
    verCostos: permisos.costos,
    actualizarCostos,
    registrarCompra: compra,
    metodoPagoId: metodoValido,
  };
  const error = validarEntrada(form);
  const totales = totalesEntrada(lineas);

  const agregar = (p: ProductoCoincidencia) => {
    const r = agregarProducto(lineas, p);
    setLineas(r.lineas);
    const linea = r.lineas.find((l) => l.productoId === p.id)!;
    setAviso(r.existente ? `${p.nombre}: ahora ${linea.cantidadTxt} unidad(es).` : `Se agregó ${p.nombre}.`);
    mutation.reset();
    if (!r.existente) precargar(p.id);
  };
  const editar = (productoId: string, patch: Partial<LineaEntrada>) =>
    setLineas((ls) => ls.map((l) => (l.productoId === productoId ? { ...l, ...patch } : l)));

  const metodoNombre = metodos.metodos.find((m) => m.id === metodoValido)?.nombre ?? "";
  const resumen = [
    `Se registrará la entrada de ${formatNumber(totales.productos)} producto(s) (${formatNumber(totales.unidades)} unidad(es)) en ${almacenNombre}`,
    proveedor ? ` de ${proveedor.nombre}` : "",
    numeroFactura.trim() ? `, factura ${numeroFactura.trim()}` : "",
    ".",
    permisos.costos ? ` Total: ${formatCurrency(totales.total)}.` : "",
    permisos.costos && actualizarCostos ? " Se actualizará el costo de los productos." : "",
    compra ? ` La compra quedará en Finanzas pagada con ${metodoNombre}.` : "",
  ].join("");

  const guardar = () => {
    if (error) return;
    mutation.mutate(construirPayload(form), {
      onSuccess: (e) => {
        Alert.alert("Entrada registrada", `Se registró la entrada ${e.numero}.`);
        router.replace(`/(app)/inventario/entradas/${e.id}?nueva=1` as Href);
      },
    });
  };

  return (
    <Screen>
      <SectionCard title="Datos de la entrada" icon="receipt-long">
        <ProveedorPicker value={proveedor} onChange={setProveedor} permitido={permisos.proveedores} />
        <AlmacenSelector
          label="Almacén que recibe"
          almacenes={alm.almacenes}
          value={almacenId}
          onChange={setAlmacen}
          isLoading={alm.query.isLoading}
          error={alm.query.error}
          onRetry={() => void alm.query.refetch()}
        />
        <Field label="Factura o remisión (opcional)" value={numeroFactura} onChange={setFactura} autoCapitalize="characters" />
        <Field label="Fecha del documento (AAAA-MM-DD)" value={fechaDocumento} onChange={setFecha} keyboardType="numbers-and-punctuation" />
        <Field label="Observaciones (opcional)" value={observaciones} onChange={setObservaciones} multiline />
      </SectionCard>

      <SectionCard title="Productos" icon="inventory-2">
        {permisos.buscarProductos ? (
          <ProductoBuscador onAdd={agregar} />
        ) : (
          <Line tone="secondary">Para buscar productos necesitas el permiso productos:ver.</Line>
        )}
        {aviso ? <Line tone="success">{aviso}</Line> : null}
        {lineas.length === 0 ? (
          <Line tone="secondary">Busca o escanea los productos que llegaron. Si repites uno, se suma a su cantidad.</Line>
        ) : null}
        {lineas.map((l) => (
          <LineaEntradaCard
            key={l.productoId}
            linea={l}
            verCostos={permisos.costos}
            onCantidad={(v) => editar(l.productoId, { cantidadTxt: v })}
            onCosto={(v) => editar(l.productoId, { costoTxt: v, costoEditado: true })}
            onQuitar={() => {
              setLineas((ls) => ls.filter((x) => x.productoId !== l.productoId));
              setAviso(null);
            }}
          />
        ))}
      </SectionCard>

      {permisos.costos || permisos.compras ? (
        <SectionCard title="Opciones" icon="tune">
          {permisos.costos ? (
            <SwitchRow
              icon="price-change"
              label="Actualizar costo de los productos"
              hint="El precio de compra de cada producto pasa a ser el costo de esta entrada."
              value={actualizarCostos}
              onChange={setActualizarCostos}
            />
          ) : null}
          {permisos.compras ? (
            <SwitchRow
              icon="account-balance-wallet"
              label="Registrar compra en Finanzas"
              hint="Crea la compra con el proveedor, la factura y el total."
              value={registrarCompra}
              onChange={setRegistrarCompra}
            />
          ) : null}
          {compra ? (
            <>
              <Line tone="secondary">Método de pago de la compra</Line>
              <QueryState
                isLoading={metodos.query.isLoading}
                error={metodos.query.error}
                onRetry={() => void metodos.query.refetch()}
                empty={!metodos.query.isLoading && metodos.metodos.length === 0 && "No hay métodos de pago disponibles."}
              />
              <Chips
                options={metodos.metodos.map((m) => ({ value: m.id, label: m.nombre }))}
                value={metodoValido ?? ""}
                onChange={setMetodo}
              />
            </>
          ) : null}
        </SectionCard>
      ) : null}

      <SectionCard title="Resumen" icon="summarize">
        <InfoRow label="Productos" value={formatNumber(totales.productos)} />
        <InfoRow label="Unidades" value={formatNumber(totales.unidades)} />
        {permisos.costos ? (
          <>
            <Divider />
            <InfoRow label="Total" value={formatCurrency(totales.total)} big />
          </>
        ) : null}
      </SectionCard>

      {lineas.length > 0 && error ? <Line tone="error">{error}</Line> : null}
      {mutation.error ? (
        <Line tone="error">
          {mutation.error instanceof ApiError && mutation.error.message
            ? mutation.error.message
            : "No se pudo registrar la entrada."}
        </Line>
      ) : null}
      <ActionButton
        variant="primary"
        icon="move-to-inbox"
        label="Registrar entrada"
        disabled={!!error}
        busy={mutation.isPending}
        onPress={guardar}
        confirm={{ title: "Confirmar entrada", message: resumen, confirmText: "Registrar" }}
      />
    </Screen>
  );
}
