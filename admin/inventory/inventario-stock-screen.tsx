import { BarcodeScannerModal } from "@/admin/sales/components/barcode-scanner-modal";
import { EmptyState } from "@/components/ui/design";
import {
  Chips,
  Line,
  Pager,
  QueryState,
  Screen,
  Title,
  useThemeColors,
} from "@/components/ui/kit";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { type Href, useRouter } from "expo-router";
import { formatNumber } from "@/core/format";
import { useState } from "react";
import { View } from "react-native";

import { STOCK_PAGE_SIZE, type StockItem } from "./adapters";
import { AlmacenSelector } from "./components/almacen-selector";
import { ActionsFab, type FabAction } from "./components/actions-fab";
import { SearchInput } from "./components/search-input";
import { StatTiles } from "./components/stat-tiles";
import { StockCard } from "./components/stock-card";
import {
  MIN_BUSQUEDA,
  useAlmacenInventario,
  useInventarioPermisos,
  useStockBajoQuery,
  useStockInventarioQuery,
} from "./hooks";

export const PLACEHOLDER_BUSQUEDA_STOCK = "Nombre, código o código de barras";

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

  const agotadosAlmacen = bajosAlmacen.filter((s) => s.disponible <= 0).length;
  const acciones: FabAction[] = [
    ...(permisos.entradas
      ? [
          {
            key: "entrada",
            icon: "move-to-inbox" as const,
            title: "Nueva entrada de mercancía",
            subtitle: "Proveedor, factura y varios productos",
            onPress: () => router.push("/(app)/inventario/entradas/nueva" as Href),
          },
        ]
      : []),
    ...(permisos.registrar
      ? [
          {
            key: "mov",
            icon: "swap-vert" as const,
            title: "Registrar movimiento",
            subtitle: "Salida, ajuste o traslado",
            onPress: () => irMovimiento(),
          },
        ]
      : []),
    {
      key: "entradas",
      icon: "receipt-long",
      title: "Entradas registradas",
      subtitle: "Recepciones por proveedor y factura",
      onPress: () => router.push("/(app)/inventario/entradas" as Href),
    },
    {
      key: "hist",
      icon: "history",
      title: "Historial de movimientos",
      subtitle: "Entradas, salidas, ventas y traslados",
      onPress: () => irHistorial(),
    },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Screen>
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
        {alm.almacenId ? (
          <StatTiles
            stats={[
              { label: "Productos", value: stock.data ? formatNumber(total) : "—", icon: "inventory-2", tone: "brand" },
              {
                label: "Bajo mínimo",
                value: bajo.data ? formatNumber(bajosAlmacen.length) : "—",
                icon: "trending-down",
                tone: "warning",
              },
              { label: "Agotados", value: bajo.data ? formatNumber(agotadosAlmacen) : "—", icon: "remove-shopping-cart", tone: "error" },
            ]}
          />
        ) : null}
        <SearchInput
          placeholder={PLACEHOLDER_BUSQUEDA_STOCK}
          value={texto}
          onChange={(v) => {
            setTexto(v);
            setPagina(1);
          }}
          onScan={permisos.buscarProductos ? () => setScanner(true) : undefined}
        />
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
        />
        {!query.isLoading && !query.error && !!alm.almacenId && items.length === 0 ? (
          <EmptyState
            icon={vista === "bajo" ? "check-circle-outline" : t.length >= MIN_BUSQUEDA ? "search-off" : "inventory-2"}
            title={
              vista === "bajo"
                ? "No hay productos con stock bajo."
                : t.length >= MIN_BUSQUEDA
                  ? "No se encontraron productos."
                  : "No hay stock registrado en este almacén."
            }
          />
        ) : null}
        {items.map((i) => (
          <StockCard
            key={`${i.productoId}:${i.almacenId}`}
            item={i}
            onMover={permisos.registrar ? () => irMovimiento(i) : undefined}
            onHistorial={() => irHistorial(i)}
          />
        ))}
        {vista === "todos" && !tolerante && total > STOCK_PAGE_SIZE ? (
          <Pager page={pagina} pageSize={STOCK_PAGE_SIZE} total={total} onChange={setPagina} />
        ) : null}
        {/* Espacio para que el botón flotante no tape la última tarjeta. */}
        <View style={{ height: 48 }} />
      </Screen>
      <ActionsFab label="Acciones" actions={acciones} />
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
    </View>
  );
}
