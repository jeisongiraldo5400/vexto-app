import { formatFechaHora } from '@/admin/cash-register/adapters';
import { useCajaStatus } from '@/admin/cash-register/hooks';
import { ListCard } from '@/components/ui/design';
import { CAJA_ROUTE } from '@/core/caja/caja-guard';
import { type Href, useRouter } from 'expo-router';

/**
 * Estado de la caja propia (solo si la empresa usa el módulo caja y el usuario puede
 * consultarla). Reutiliza la misma consulta que el POS.
 */
export function CajaHomeCard() {
  const status = useCajaStatus();
  const router = useRouter();
  if (!status.habilitada || !status.consultable || status.isLoading) return null;
  const abierta = status.abierta;
  return (
    <ListCard
      icon={abierta ? 'lock-open' : 'lock-outline'}
      tone={abierta ? 'success' : 'warning'}
      title={abierta ? 'Caja abierta' : 'Caja cerrada'}
      subtitle={
        abierta
          ? `Desde ${formatFechaHora(status.sesion?.abiertaAt)}`
          : 'Ábrela para poder registrar cobros'
      }
      badge={abierta ? 'Activa' : 'Cerrada'}
      badgeTone={abierta ? 'success' : 'warning'}
      label={abierta ? 'Caja abierta. Ver caja' : 'Caja cerrada. Abrir caja'}
      onPress={() => router.push(CAJA_ROUTE as Href)}
    />
  );
}
