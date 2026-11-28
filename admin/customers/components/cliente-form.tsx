import { InfoRow, SectionCard } from "@/components/ui/design";
import { Chips, Field } from "@/components/ui/kit";
import type { TipoDocumentoCliente } from "@/core/types";

import { TIPOS_DOCUMENTO, type ClienteFormValues } from "../adapters";

/** Campos del cliente agrupados por secciones. En edición el documento es de solo lectura. */
export function ClienteForm({
  values,
  onChange,
  editing,
}: {
  values: ClienteFormValues;
  onChange: (patch: Partial<ClienteFormValues>) => void;
  editing: boolean;
}) {
  const isNit = values.tipoDocumento === "NIT";
  const set =
    (k: keyof ClienteFormValues) =>
    (v: string) =>
      onChange({ [k]: v });
  return (
    <>
      <SectionCard title="Identificación" icon="badge">
        {editing ? (
          <InfoRow
            label="Documento"
            value={`${values.tipoDocumento} ${values.numeroDocumento}`}
          />
        ) : (
          <>
            <Chips<TipoDocumentoCliente>
              options={TIPOS_DOCUMENTO}
              value={values.tipoDocumento}
              onChange={(tipoDocumento) => onChange({ tipoDocumento })}
            />
            <Field
              label="Número de documento"
              value={values.numeroDocumento}
              onChange={set("numeroDocumento")}
            />
          </>
        )}
      </SectionCard>
      <SectionCard
        title={isNit ? "Empresa" : "Datos personales"}
        icon={isNit ? "business" : "person-outline"}
      >
        {isNit ? (
          <Field
            label="Razón social"
            value={values.razonSocial}
            onChange={set("razonSocial")}
          />
        ) : (
          <>
            <Field label="Nombre" value={values.nombre} onChange={set("nombre")} />
            <Field
              label="Apellido"
              value={values.apellido}
              onChange={set("apellido")}
            />
          </>
        )}
      </SectionCard>
      <SectionCard title="Contacto" icon="contact-phone">
        <Field
          label="Teléfono"
          value={values.telefono}
          onChange={set("telefono")}
          keyboardType="phone-pad"
        />
        <Field
          label="Correo electrónico"
          value={values.email}
          onChange={set("email")}
          keyboardType="email-address"
          autoCapitalize="none"
        />
      </SectionCard>
      <SectionCard title="Ubicación" icon="place">
        <Field
          label="Dirección"
          value={values.direccion}
          onChange={set("direccion")}
        />
        <Field label="Ciudad" value={values.ciudad} onChange={set("ciudad")} />
      </SectionCard>
    </>
  );
}
