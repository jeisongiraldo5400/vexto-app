import { beforeEach, describe, expect, it, vi } from 'vitest';

import { router } from '@/test-utils/expo-router';
import { makeUser, signInAs, withQuery } from '@/test-utils/fixtures';
import { render, waitFor } from '@/test-utils/renderer';

import { BalanceResumenCard } from './balance-resumen-card';

const { apiFetch } = vi.hoisted(() => ({ apiFetch: vi.fn() }));
vi.mock('@/core/http/api', async () => ({ ...(await import('@/core/http/api-error')), apiFetch }));

beforeEach(() => {
  vi.clearAllMocks();
  apiFetch.mockResolvedValue({
    resultados: { ventasNetas: 900000, utilidadNeta: 220000, margenNeto: 24.4 },
    flujo: { neto: 734800 },
    cartera: { saldoCreditos: 41200, saldoSeparados: 8800 },
  });
});

describe('BalanceResumenCard (en Caja)', () => {
  it('muestra el balance de hoy y abre el balance completo', async () => {
    signInAs(makeUser(['reportes:ver', 'caja:abrir'], ['reportes', 'caja'], { rol: { id: 'r', codigo: 'admin', nombre: 'Administrador' } }));
    const view = render(withQuery(<BalanceResumenCard />));
    await waitFor(() => view.getByText('Balance de hoy'));
    const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
    expect(String(apiFetch.mock.calls[0][0])).toContain(`fechaDesde=${hoy}&fechaHasta=${hoy}`);
    expect(view.text()).toContain('$220.000');
    expect(view.text()).toContain('$50.000');
    view.press(view.getByProps({ accessibilityLabel: 'Ver balance completo' }));
    expect(router.push).toHaveBeenCalledWith('/(app)/balance');
  });

  it('sin permiso de reportes no consulta ni se muestra', () => {
    signInAs(makeUser(['caja:abrir'], ['caja']));
    const view = render(withQuery(<BalanceResumenCard />));
    expect(view.queryByText('Balance de hoy')).toBeNull();
    expect(apiFetch).not.toHaveBeenCalled();
  });
});
