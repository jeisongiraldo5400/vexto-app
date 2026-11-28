import { useSessionQueryEnabled } from "@/admin/auth/hooks/use-session-query-enabled";
import { useAuthStore } from "@/admin/auth/store/auth-store";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { fetchBalanceGeneral, type RangoBalance } from "./adapters";

export function useBalanceGeneralQuery(rango: RangoBalance, permitido = true) {
  const empresaId = useAuthStore((s) => s.empresaId);
  const enabled = useSessionQueryEnabled();
  return useQuery({
    queryKey: ["reportes", empresaId, "balance-general", rango.fechaDesde, rango.fechaHasta],
    queryFn: () => fetchBalanceGeneral(rango),
    enabled: enabled && permitido,
    placeholderData: keepPreviousData,
  });
}
