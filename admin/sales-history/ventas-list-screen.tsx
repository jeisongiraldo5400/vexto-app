import { useAuthStore } from "@/admin/auth/store/auth-store";
import {
  ActionButton,
  Chips,
  Field,
  Line,
  Pager,
  QueryState,
  Screen,
  Title,
} from "@/components/ui/kit";
import { canAccess } from "@/core/permissions";
import { type Href, useRouter } from "expo-router";
import { useState } from "react";

import {
  ESTADO_VENTA_FILTROS,
  RANGO_FILTROS,
  VENTAS_PAGE_SIZE,
  type RangoFechas,
} from "./adapters";
import { VentaRow } from "./components/venta-row";
import { useVentaPorNumeroQuery, useVentasQuery } from "./hooks";

export function VentasListScreen() {
  const user = useAuthStore((s) => s.user);
  if (!canAccess(user, "ventas", "ventas:ver", "pos:ver"))
    return (
      <Screen>
        <Title>Ventas</Title>
        <Line tone="secondary">No tienes permiso para ver el historial de ventas.</Line>
      </Screen>
    );
  return <VentasList />;
}

function VentasList() {
  const router = useRouter();
  const [rango, setRango] = useState<RangoFechas>("hoy");
  const [estado, setEstado] = useState("");
  const [pagina, setPagina] = useState(1);
  const [texto, setTexto] = useState("");
  const [numero, setNumero] = useState("");

  const q = useVentasQuery({ rango, estado, pagina });
  const busqueda = useVentaPorNumeroQuery(numero);
  const items = q.data?.ventas ?? [];
  const abrir = (id: string) => router.push(`/(app)/ventas/${id}` as Href);

  return (
    <Screen>
      <Title subtitle="Historial, detalle y anulación de ventas.">Ventas</Title>

      <Field
        label="Número de factura"
        value={texto}
        onChange={setTexto}
        autoCapitalize="characters"
      />
      <ActionButton
        label="Buscar factura"
        disabled={!texto.trim()}
        onPress={() => setNumero(texto.trim())}
      />

      {numero ? (
        <>
          <QueryState
            isLoading={busqueda.isLoading}
            error={busqueda.error}
            onRetry={() => void busqueda.refetch()}
            empty={
              !busqueda.isLoading &&
              busqueda.data === null &&
              `No se encontró la factura ${numero}.`
            }
          />
          {busqueda.data ? (
            <VentaRow venta={busqueda.data} onPress={() => abrir(busqueda.data!.id)} />
          ) : null}
          <ActionButton
            label="Ver historial"
            onPress={() => {
              setNumero("");
              setTexto("");
            }}
          />
        </>
      ) : (
        <>
          <Chips
            options={RANGO_FILTROS}
            value={rango}
            onChange={(v) => {
              setRango(v);
              setPagina(1);
            }}
          />
          <Chips
            options={ESTADO_VENTA_FILTROS}
            value={estado}
            onChange={(v) => {
              setEstado(v);
              setPagina(1);
            }}
          />
          <QueryState
            isLoading={q.isLoading}
            error={q.error}
            onRetry={() => void q.refetch()}
            empty={!q.isLoading && items.length === 0 && "No hay ventas en este periodo."}
          />
          {items.map((v) => (
            <VentaRow key={v.id} venta={v} onPress={() => abrir(v.id)} />
          ))}
          {(q.data?.total ?? 0) > VENTAS_PAGE_SIZE && (
            <Pager
              page={pagina}
              pageSize={VENTAS_PAGE_SIZE}
              total={q.data?.total ?? 0}
              onChange={setPagina}
            />
          )}
        </>
      )}
    </Screen>
  );
}
