export const productsQueryKeys = {
  productos: (busqueda: string) => ['productos', { busqueda }] as const,
  catalogo: (busqueda: string) => ['productos', 'catalogo', { busqueda }] as const,
  parecidos: (texto: string) => ['productos', 'parecidos', texto] as const,
} as const;
