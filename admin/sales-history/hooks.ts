import { useSessionQueryEnabled } from "@/admin/auth/hooks/use-session-query-enabled";
import { useAuthStore } from "@/admin/auth/store/auth-store";
import { useMetodosPagoQuery } from "@/admin/sales/hooks/use-metodos-pago-query";
import { cajaHabilitada } from "@/core/caja/caja-guard";
import { newIdempotencyIntent } from "@/core/http/idempotent";
import { formatMontoInput, parseMonto } from "@/core/utils/money";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";

import {
  anularVenta,
  errorAnulacion,
  fetchVentaDetalle,
  fetchVentaPorNumero,
  fetchVentas,
  MIN_MOTIVO_ANULACION,
  sugerirReembolsos,
  totalReembolso,
  validarReembolsos,
  type VentaDetalle,
  type VentasFiltros,
} from "./adapters";

/** Anular una venta cambia ventas, caja, pagos, créditos, inventario y el tablero. */
export const ANULAR_VENTA_INVALIDATE = [
  ["ventas"],
  ["caja"],
  ["pagos"],
  ["creditos"],
  ["dashboard"],
  ["stock"],
  ["productos"],
];

export function useVentasQuery(filtros: VentasFiltros) {
  const empresaId = useAuthStore((s) => s.empresaId);
  const enabled = useSessionQueryEnabled();
  return useQuery({
    queryKey: [
      "ventas",
      empresaId,
      "historial",
      filtros.rango,
      filtros.estado,
      filtros.pagina,
    ],
    queryFn: () => fetchVentas(filtros),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useVentaPorNumeroQuery(numero: string) {
  const empresaId = useAuthStore((s) => s.empresaId);
  const enabled = useSessionQueryEnabled();
  return useQuery({
    queryKey: ["ventas", empresaId, "numero", numero],
    queryFn: () => fetchVentaPorNumero(numero),
    enabled: enabled && !!numero,
  });
}

export function useVentaDetalleQuery(id: string) {
  const empresaId = useAuthStore((s) => s.empresaId);
  const enabled = useSessionQueryEnabled();
  return useQuery({
    queryKey: ["ventas", empresaId, "detalle", id],
    queryFn: () => fetchVentaDetalle(id),
    enabled: enabled && !!id,
  });
}

/**
 * Formulario de anulación (misma UX que la web): motivo obligatorio y, con el módulo
 * caja, reembolso propuesto igual a lo pagado por cada método. En una venta pagada el
 * reembolso es obligatorio y debe ser todo lo cobrado; en las demás es opcional.
 */
export function useAnularVentaForm(venta: VentaDetalle) {
  const user = useAuthStore((s) => s.user);
  const conCaja = cajaHabilitada(user);
  const maximo = venta.saldoReembolsable;
  const hayReembolso = conCaja && maximo > 0;
  const obligatorio = hayReembolso && venta.estado === "pagada";
  const metodosQ = useMetodosPagoQuery(hayReembolso);
  const metodos = useMemo(
    () => (Array.isArray(metodosQ.data) ? metodosQ.data : []),
    [metodosQ.data],
  );

  const sugeridas = useMemo(
    () => (hayReembolso ? sugerirReembolsos(venta.pagos, maximo, metodos) : []),
    [hayReembolso, venta.pagos, maximo, metodos],
  );

  const [motivo, setMotivo] = useState("");
  const [motivoTocado, setMotivoTocado] = useState(false);
  const [reembolsar, setReembolsar] = useState(false);
  /** Montos editados por el usuario, por método (texto es-CO). */
  const [montos, setMontos] = useState<Record<string, string>>({});
  const intent = useRef<string | null>(null);

  const activo = obligatorio || (hayReembolso && reembolsar);
  const lineas = sugeridas.map((l) => {
    const texto = montos[l.metodoPagoId] ?? formatMontoInput(l.monto);
    return {
      ...l,
      texto,
      monto: texto.trim() === "" ? 0 : parseMonto(texto),
    };
  });

  const motivoLimpio = motivo.trim();
  const motivoValido = motivoLimpio.length >= MIN_MOTIVO_ANULACION;
  const errorMotivo =
    (motivoTocado || motivo !== "") && !motivoValido
      ? `El motivo debe tener al menos ${MIN_MOTIVO_ANULACION} caracteres.`
      : null;
  const errorReembolso = activo
    ? sugeridas.length === 0
      ? "No hay pagos con métodos de caja para reembolsar."
      : validarReembolsos(lineas, maximo, obligatorio)
    : null;
  const total = activo ? totalReembolso(lineas) : 0;
  const invalid = !motivoValido || !!errorReembolso;

  const setMonto = (metodoPagoId: string, texto: string) =>
    setMontos((m) => ({ ...m, [metodoPagoId]: texto }));

  const anular = async () => {
    setMotivoTocado(true);
    if (invalid) throw new Error(errorMotivo ?? errorReembolso ?? "Datos inválidos");
    intent.current ??= newIdempotencyIntent();
    const reembolsos = activo
      ? lineas
          .filter((l) => l.monto > 0)
          .map((l) => ({
            metodoPagoId: l.metodoPagoId,
            monto: Math.round(l.monto * 100) / 100,
          }))
      : [];
    try {
      await anularVenta(
        venta.id,
        {
          motivo: motivoLimpio,
          ...(reembolsos.length ? { reembolsos } : {}),
        },
        intent.current,
      );
    } catch (e) {
      throw errorAnulacion(e);
    }
    intent.current = null;
  };

  return {
    motivo,
    setMotivo,
    setMotivoTocado,
    errorMotivo,
    hayReembolso,
    obligatorio,
    reembolsar,
    setReembolsar,
    activo,
    lineas,
    setMonto,
    total,
    maximo,
    errorReembolso,
    invalid,
    anular,
  };
}
