import { useAuthStore } from "@/admin/auth/store/auth-store";
import {
  ActionButton,
  Chips,
  Field,
  Line,
  QueryState,
  Screen,
  Title,
} from "@/components/ui/kit";
import { Divider, InfoRow, ListCard, SectionCard } from "@/components/ui/design";
import { formatNumber } from "@/core/format";
import { ApiError } from "@/core/http/api-error";
import { parseCantidad } from "@/core/utils/money";
import { type Href, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

import {
  MOTIVOS,
  TIPO_LABEL,
  cantidadResultante,
  componerObservaciones,
  validarMovimiento,
  type ProductoCoincidencia,
  type TipoRegistro,
} from "./adapters";
import { AlmacenSelector } from "./components/almacen-selector";
import { ProductoPicker } from "./components/producto-picker";
import { estadoStock } from "./components/stock-estado";
import {
  useAlmacenInventario,
  useInventarioPermisos,
  useRegistrarMovimientoMutation,
  useStockProductoInventarioQuery,
} from "./hooks";

const AYUDA: Record<TipoRegistro, string> = {
  entrada: "Suma unidades: usa “Nueva entrada de mercancía”.",
  salida: "Resta unidades: daño, pérdida o uso interno.",
  ajuste: "Conteo físico: fija la cantidad real que hay en el almacén.",
  transferencia: "Mueve unidades disponibles a otro almacén.",
};

type Params = {
  productoId?: string;
  almacenId?: string;
  nombre?: string;
  codigo?: string;
  tipo?: string;
};

/** Registra entrada, salida, ajuste o traslado con confirmación previa. */
export function InventarioMovimientoScreen() {
  const params = useLocalSearchParams<Params>();
  const router = useRouter();
  const empresaId = useAuthStore((s) => s.empresaId);
  const permisos = useInventarioPermisos();
  const alm = useAlmacenInventario();
  const tipoInicial = permisos.tipos.find((t) => t === params.tipo) ?? permisos.tipos[0];
  const [tipoElegido, setTipo] = useState<TipoRegistro | undefined>(tipoInicial);
  const [producto, setProducto] = useState<ProductoCoincidencia | null>(
    params.productoId
      ? {
          id: params.productoId,
          nombre: params.nombre ?? "Producto",
          codigo: params.codigo ?? null,
          codigoBarras: null,
        }
      : null,
  );
  const [cantidadTxt, setCantidadTxt] = useState("");
  const [motivo, setMotivo] = useState("");
  const [detalle, setDetalle] = useState("");
  const [destinoId, setDestinoId] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);

  // El almacén que llega desde la pantalla de stock pasa a ser el elegido.
  const { elegir } = alm;
  useEffect(() => {
    if (params.almacenId && empresaId) elegir(params.almacenId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.almacenId, empresaId]);

  // Las entradas tienen su propio flujo (varios productos, proveedor y factura).
  const urlEntrada = () => {
    const q = new URLSearchParams();
    if (producto) {
      q.set("productoId", producto.id);
      q.set("nombre", producto.nombre);
      if (producto.codigo) q.set("codigo", producto.codigo);
    }
    if (alm.almacenId) q.set("almacenId", alm.almacenId);
    const s = q.toString();
    return (`/(app)/inventario/entradas/nueva${s ? `?${s}` : ""}`) as Href;
  };
  useEffect(() => {
    if (params.tipo === "entrada" && permisos.entradas) router.replace(urlEntrada());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.tipo, permisos.entradas]);

  const almacenId = alm.almacenId;
  const stockQ = useStockProductoInventarioQuery(almacenId, producto);
  const mutation = useRegistrarMovimientoMutation();
  const stock = stockQ.data ?? null;

  if (!tipoElegido)
    return (
      <Screen>
        <Title>Movimiento de inventario</Title>
        <Line tone="secondary">
          No tienes permiso para registrar movimientos (inventario:crear o inventario:editar).
        </Line>
      </Screen>
    );

  const multiAlmacen = alm.almacenes.length > 1;
  const tipos = permisos.tipos.filter((t) => t !== "transferencia" || multiAlmacen);
  const tipo = tipos.includes(tipoElegido) ? tipoElegido : (tipos[0] ?? tipoElegido);
  const cantidad = parseCantidad(cantidadTxt);
  // Con un solo almacén posible como destino, queda elegido.
  const candidatosDestino = alm.almacenes.filter((a) => a.id !== almacenId);
  const destinoValido = candidatosDestino.some((a) => a.id === destinoId)
    ? destinoId
    : candidatosDestino.length === 1
      ? candidatosDestino[0].id
      : null;
  const destino = tipo === "transferencia" ? destinoValido : null;
  const escrita = cantidadTxt.trim() !== "";
  const validacion = validarMovimiento({
    tipo,
    cantidad,
    stock,
    almacenId,
    almacenDestinoId: destino,
  });
  // El error se muestra cuando ya se escribió la cantidad.
  const error = escrita ? validacion : null;
  const listo = escrita && validacion === null;
  const nombreDestino = alm.almacenes.find((a) => a.id === destino)?.nombre ?? "";
  const resultante = stock ? cantidadResultante(tipo, stock.cantidad, cantidad) : 0;

  const cambiarTipo = (t: TipoRegistro) => {
    setTipo(t);
    setMotivo("");
    setExito(null);
    mutation.reset();
  };

  const guardar = () => {
    if (!stock || !almacenId) return;
    setExito(null);
    mutation.mutate(
      {
        tipo,
        productoId: stock.productoId,
        almacenId,
        cantidad,
        almacenDestinoId: destino ?? undefined,
        observaciones: componerObservaciones(motivo, detalle),
      },
      {
        onSuccess: () => {
          setExito(
            `Movimiento registrado (${TIPO_LABEL[tipo].toLowerCase()}): ${stock.nombre} quedó en ${formatNumber(resultante)} unidad(es)` +
              (tipo === "transferencia" ? ` en ${alm.almacen?.nombre ?? "origen"}.` : "."),
          );
          setCantidadTxt("");
          setDetalle("");
          setMotivo("");
        },
      },
    );
  };

  const resumen =
    tipo === "ajuste"
      ? `Se fijará el stock de ${stock?.nombre} en ${alm.almacen?.nombre ?? "el almacén"} de ${stock?.cantidad} a ${cantidad} unidad(es).`
      : tipo === "transferencia"
        ? `Se trasladarán ${cantidad} unidad(es) de ${stock?.nombre} de ${alm.almacen?.nombre ?? "origen"} a ${nombreDestino}.`
        : `Se registrará una ${TIPO_LABEL[tipo].toLowerCase()} de ${cantidad} unidad(es) de ${stock?.nombre} en ${alm.almacen?.nombre ?? "el almacén"} (quedará en ${resultante}).`;

  return (
    <Screen>
      {permisos.entradas ? (
        <ListCard
          icon="move-to-inbox"
          title="¿Llegó mercancía?"
          subtitle="Registra una entrada con proveedor, factura y varios productos."
          label="Nueva entrada de mercancía"
          onPress={() => router.push(urlEntrada())}
        />
      ) : null}
      <SectionCard title="Tipo de movimiento" icon="swap-vert">
        <Chips
          options={tipos.map((t) => ({ value: t, label: TIPO_LABEL[t] }))}
          value={tipo}
          onChange={cambiarTipo}
        />
        <Line tone="secondary">{AYUDA[tipo]}</Line>
      </SectionCard>

      <SectionCard title={tipo === "transferencia" ? "Almacenes" : "Almacén"} icon="warehouse">
        <AlmacenSelector
          label={tipo === "transferencia" ? "Almacén origen" : "Almacén"}
          almacenes={alm.almacenes}
          value={almacenId}
          onChange={(id) => {
            alm.elegir(id);
            if (id === destinoId) setDestinoId(null);
            setExito(null);
          }}
          isLoading={alm.query.isLoading}
          error={alm.query.error}
          onRetry={() => void alm.query.refetch()}
        />
        {tipo === "transferencia" ? (
          <AlmacenSelector
            label="Almacén destino"
            almacenes={alm.almacenes}
            excluir={almacenId}
            value={destinoValido}
            onChange={setDestinoId}
            isLoading={false}
            error={null}
            onRetry={() => {}}
          />
        ) : null}
      </SectionCard>

      <SectionCard title="Producto" icon="inventory-2">
        {permisos.buscarProductos || producto ? (
          <ProductoPicker
            value={producto}
            onChange={(p) => {
              setProducto(p);
              setExito(null);
            }}
          />
        ) : (
          <Line tone="secondary">
            Para buscar productos necesitas el permiso productos:ver. Elige el producto desde la pantalla de stock.
          </Line>
        )}
        {producto ? (
          <QueryState
            isLoading={stockQ.isLoading}
            error={stockQ.error}
            onRetry={() => void stockQ.refetch()}
          />
        ) : null}
        {stock ? (
          <View style={{ gap: 6 }}>
            <Divider />
            <InfoRow label="Disponible" value={formatNumber(stock.disponible)} tone={estadoStock(stock).tone} bold />
            <Line tone="secondary">
              {`Actual: total ${formatNumber(stock.cantidad)} · reservado ${formatNumber(stock.reservada)} · disponible ${formatNumber(stock.disponible)}`}
            </Line>
          </View>
        ) : null}
      </SectionCard>

      <SectionCard title={tipo === "ajuste" ? "Cantidad real contada" : "Cantidad"} icon="pin">
        <Field
          kind="int"
          label={tipo === "ajuste" ? "Cantidad real" : "Cantidad"}
          value={cantidadTxt}
          onChange={(v) => {
            setCantidadTxt(v);
            setExito(null);
          }}
        />
        {stock && listo ? (
          <Line tone="secondary">{`Quedará en ${formatNumber(resultante)} unidad(es).`}</Line>
        ) : null}
        {error ? <Line tone="error">{error}</Line> : null}
      </SectionCard>

      <SectionCard title="Motivo" icon="notes">
        <Chips
          options={[{ value: "", label: "Sin motivo" }, ...MOTIVOS[tipo].map((m) => ({ value: m, label: m }))]}
          value={motivo}
          onChange={setMotivo}
        />
        <Field
          label="Observaciones (opcional)"
          value={detalle}
          onChange={setDetalle}
          multiline
        />
      </SectionCard>

      {mutation.error ? (
        <Line tone="error">
          {mutation.error instanceof ApiError && mutation.error.message
            ? mutation.error.message
            : "No se pudo registrar el movimiento."}
        </Line>
      ) : null}
      {exito ? <Line tone="success">{exito}</Line> : null}
      <ActionButton
        variant="primary"
        label={`Registrar ${TIPO_LABEL[tipo].toLowerCase()}`}
        disabled={!listo}
        busy={mutation.isPending}
        onPress={guardar}
        confirm={{
          title: `Confirmar ${TIPO_LABEL[tipo].toLowerCase()}`,
          message: resumen,
          confirmText: "Registrar",
        }}
      />
    </Screen>
  );
}
