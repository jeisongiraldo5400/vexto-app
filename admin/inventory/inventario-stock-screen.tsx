import { BarcodeScannerModal } from "@/admin/sales/components/barcode-scanner-modal";
import {
  ActionButton,
  Chips,
  Field,
  Line,
  Pager,
  QueryState,
  Screen,
  Title,
  useThemeColors,
} from "@/components/ui/kit";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { type Href, useRouter } from "expo-router";
import { useState } from "react";

import { STOCK_PAGE_SIZE, type StockItem } from "./adapters";
import { AlmacenSelector } from "./components/almacen-selector";
import { StockCard } from "./components/stock-card";
import {
  MIN_BUSQUEDA,
  useAlmacenInventario,
  useInventarioPermisos,
  useStockBajoQuery,
  useStockInventarioQuery,
} from "./hooks";

type Vista = "todos" | "bajo";
const VISTAS: { value: Vista; label: string }[] = [
  { value: "todos", label: "Todos" },
  { value: "bajo", label: "Stock bajo" },
];

const normalizar = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Stock por almacén: disponible, reservado y total; búsqueda, escaneo y stock bajo. */
export function InventarioStockScreen() {
  const router = useRouter();
  const c = useThemeColors();
  const permisos = useInventarioPermisos();
  const alm = useAlmacenInventario();
  const [texto, setTexto] = useState("");
  const [vista, setVista] = useState<Vista>("todos");
  const [pagina, setPagina] = useState(1);
  const [scanner, setScanner] = useState(false);
  const busqueda = useDebouncedValue(texto, 350);
  const stock = useStockInventarioQuery(alm.almacenId, busqueda, pagina);
  const bajo = useStockBajoQuery();

  if (!permisos.ver)
    return (
      <Screen>
        <Title>Inventario</Title>
        <Line tone="secondary">
          No tienes permiso para ver el inventario (inventario:ver).
        </Line>
      </Screen>
    );

  const t = busqueda.trim();
  const tolerante = permisos.buscarProductos && t.length >= MIN_BUSQUEDA;
  const bajosAlmacen = (bajo.data ?? []).filter(
    (s) =>
      s.almacenId === alm.almacenId &&
      (t.length < MIN_BUSQUEDA ||
        normalizar(`${s.nombre} ${s.codigo ?? ""}`).includes(normalizar(t))),
  );
  const items: StockItem[] = vista === "bajo" ? bajosAlmacen : (stock.data?.items ?? []);
  const query = vista === "bajo" ? bajo : stock;
  const total = stock.data?.total ?? 0;

  const irMovimiento = (i?: StockItem) =>
    router.push(
      (i
        ? `/(app)/inventario/movimiento?productoId=${i.productoId}&almacenId=${i.almacenId}&nombre=${encodeURIComponent(i.nombre)}${i.codigo ? `&codigo=${encodeURIComponent(i.codigo)}` : ""}`
        : "/(app)/inventario/movimiento") as Href,
    );
  const irHistorial = (i?: StockItem) =>
    router.push(
      (i
        ? `/(app)/inventario/historial?productoId=${i.productoId}&nombre=${encodeURIComponent(i.nombre)}`
        : "/(app)/inventario/historial") as Href,
    );

  return (
    <Screen>
      <Title subtitle="Existencias por almacén.">Inventario</Title>
      <AlmacenSelector
        almacenes={alm.almacenes}
        value={alm.almacenId}
        onChange={(id) => {
          alm.elegir(id);
          setPagina(1);
        }}
        isLoading={alm.query.isLoading}
        error={alm.query.error}
        onRetry={() => void alm.query.refetch()}
      />
      {permisos.registrar ? (
        <ActionButton
          variant="primary"
          label="Registrar movimiento"
          onPress={() => irMovimiento()}
        />
      ) : null}
      <ActionButton label="Historial de movimientos" onPress={() => irHistorial()} />
      <Field
        label="Buscar producto (nombre o código)"
        value={texto}
        onChange={(v) => {
          setTexto(v);
          setPagina(1);
        }}
      />
      {permisos.buscarProductos ? (
        <ActionButton label="Escanear código de barras" onPress={() => setScanner(true)} />
      ) : null}
      <Chips options={VISTAS} value={vista} onChange={setVista} />
      {vista === "bajo" && bajo.data ? (
        <Line tone="secondary">
          {`${bajosAlmacen.length} producto(s) en o por debajo del mínimo.`}
        </Line>
      ) : null}
      <QueryState
        isLoading={query.isLoading}
        error={query.error}
        onRetry={() => void query.refetch()}
        empty={
          !query.isLoading &&
          !!alm.almacenId &&
          items.length === 0 &&
          (vista === "bajo"
            ? "No hay productos con stock bajo."
            : t.length >= MIN_BUSQUEDA
              ? "No se encontraron productos."
              : "No hay stock registrado en este almacén.")
        }
      />
      {items.map((i) => (
        <StockCard
          key={`${i.productoId}:${i.almacenId}`}
          item={i}
          tint={c.tint}
          onMover={permisos.registrar ? () => irMovimiento(i) : undefined}
          onHistorial={() => irHistorial(i)}
        />
      ))}
      {vista === "todos" && !tolerante && total > STOCK_PAGE_SIZE ? (
        <Pager page={pagina} pageSize={STOCK_PAGE_SIZE} total={total} onChange={setPagina} />
      ) : null}
      <BarcodeScannerModal
        visible={scanner}
        tint={c.tint}
        feedback={null}
        onClose={() => setScanner(false)}
        onClearFeedback={() => {}}
        onCode={(code) => {
          // La búsqueda tolerante también encuentra por código de barras.
          setTexto(code);
          setVista("todos");
          setPagina(1);
          setScanner(false);
        }}
      />
    </Screen>
  );
}
