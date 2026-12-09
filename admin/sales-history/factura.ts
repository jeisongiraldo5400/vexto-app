import {
  fetchEmpresaActual,
  formatFechaHora,
} from "@/admin/cash-register/adapters";
import { formatCurrency } from "@/core/format";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import {
  devolucionVentaLabel,
  estadoVentaLabel,
  metodosPagoTexto,
  type VentaDetalle,
} from "./adapters";

export type FacturaData = {
  empresa?: { nombre: string; nit?: string | null } | null;
  venta: VentaDetalle;
};

const esc = (v: unknown) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const row = (label: string, value: string, bold = false) =>
  `<tr${bold ? ' class="b"' : ""}><td>${esc(label)}</td><td class="r">${esc(value)}</td></tr>`;

/** Factura/ticket de venta (HTML de 80 mm para imprimir o exportar a PDF). */
export function buildFacturaHtml({ empresa, venta: v }: FacturaData): string {
  const money = (n: number) => formatCurrency(n);
  const anulada = v.estado === "cancelada";

  const cabecera = [
    row("Factura", v.numeroFactura, true),
    row("Fecha", formatFechaHora(v.fecha)),
    row("Cliente", v.clienteNombre || "Sin cliente"),
    row("Vendedor", v.usuarioNombre || "—"),
    ...(v.almacenNombre ? [row("Almacén", v.almacenNombre)] : []),
    row(
      "Estado",
      [estadoVentaLabel(v), devolucionVentaLabel(v)].filter(Boolean).join(" · "),
    ),
  ];

  const items = v.items
    .map(
      (i) =>
        `<tr><td>${esc(i.productoNombre)}<br/><span class="s">${esc(`${i.cantidad} × ${money(i.precioUnitario)}`)}</span></td><td class="r">${esc(money(i.subtotal))}</td></tr>`,
    )
    .join("");

  const totales = [
    row("Subtotal", money(v.subtotal)),
    ...(v.impuesto > 0 ? [row("IVA", money(v.impuesto))] : []),
    row("Total", money(v.total), true),
    row("Pagado", money(v.totalPagado)),
    ...(v.saldoPendiente > 0
      ? [row("Saldo pendiente", money(v.saldoPendiente), true)]
      : []),
  ];

  const pagos = v.pagos
    .filter((p) => p.estado === "completado")
    .map((p) => row(p.metodoPagoNombre || "Pago", money(p.monto)));

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Factura ${esc(v.numeroFactura)}</title>
<style>
  @page { margin: 8mm; }
  body { font-family: -apple-system, 'Helvetica Neue', Arial, sans-serif; font-size: 12px; color: #000; max-width: 80mm; margin: 0 auto; }
  h1 { font-size: 16px; text-align: center; margin: 0 0 2px; }
  h2 { font-size: 12px; text-transform: uppercase; border-top: 1px dashed #000; padding-top: 6px; margin: 10px 0 4px; }
  p { margin: 2px 0; }
  .c { text-align: center; }
  .s { color: #444; font-size: 11px; }
  .anulada { text-align: center; font-weight: 700; font-size: 14px; border: 2px solid #000; padding: 4px; margin: 6px 0; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 1px 0; vertical-align: top; }
  td.r { text-align: right; white-space: nowrap; padding-left: 8px; }
  tr.b td { font-weight: 700; }
</style>
</head>
<body>
  <h1>${esc(empresa?.nombre || "Factura de venta")}</h1>
  ${empresa?.nit ? `<p class="c">NIT ${esc(empresa.nit)}</p>` : ""}
  ${anulada ? '<p class="anulada">VENTA ANULADA</p>' : ""}
  <table>${cabecera.join("")}</table>
  <h2>Productos</h2>
  <table>${items}</table>
  <h2>Totales</h2>
  <table>${totales.join("")}</table>
  ${pagos.length ? `<h2>Pagos</h2><table>${pagos.join("")}</table>` : `<p>Método: ${esc(metodosPagoTexto(v))}</p>`}
  ${v.observaciones ? `<h2>Observaciones</h2><p>${esc(v.observaciones)}</p>` : ""}
  <p class="c" style="margin-top:12px">¡Gracias por su compra!</p>
  <p class="c s">Generado ${esc(formatFechaHora(new Date().toISOString()))}</p>
</body>
</html>`;
}

async function htmlDe(data: FacturaData) {
  const empresa =
    data.empresa === undefined ? await fetchEmpresaActual() : data.empresa;
  return buildFacturaHtml({ ...data, empresa });
}

/** Genera el PDF de la factura y abre la hoja de compartir (o imprime si no hay). */
export async function compartirFactura(data: FacturaData) {
  const html = await htmlDe(data);
  if (!(await Sharing.isAvailableAsync())) {
    await Print.printAsync({ html });
    return;
  }
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, {
    mimeType: "application/pdf",
    UTI: "com.adobe.pdf",
    dialogTitle: `Factura ${data.venta.numeroFactura}`,
  });
}

/** Abre el diálogo de impresión. Cerrarlo sin imprimir no es un error. */
export async function imprimirFactura(data: FacturaData) {
  const html = await htmlDe(data);
  try {
    await Print.printAsync({ html });
  } catch (e) {
    if (e instanceof Error && /did not complete|cancel/i.test(e.message))
      return;
    throw e;
  }
}
