import { formatNumber } from '@/core/format';
import type { Tone } from '@/components/ui/design';

/** Sin mínimo configurado, desde cuántas unidades se avisa "Pocas". */
export const POCAS_UNIDADES = 5;

export type StockEstado = { label: string; corto: string; tone: Tone };

/** Agotado (≤ 0), Pocas (≤ mínimo del producto o ≤ 5) o Disponible, con la cantidad. */
export function stockEstado(disponible: number, stockMinimo?: number | null): StockEstado {
  if (disponible <= 0) return { label: 'Agotado', corto: 'Agotado', tone: 'error' };
  const umbral = stockMinimo != null && stockMinimo > 0 ? stockMinimo : POCAS_UNIDADES;
  const n = formatNumber(disponible);
  if (disponible <= umbral) return { label: `Pocas · ${n}`, corto: 'Pocas', tone: 'warning' };
  return { label: `Disponible · ${n}`, corto: 'Disponible', tone: 'success' };
}
