export const productsQueryKeys = {
  productos: (busqueda: string) => ['productos', { busqueda }] as const,
  catalogo: (busqueda: string) => ['productos', 'catalogo', { busqueda }] as const,
  parecidos: (texto: string) => ['productos', 'parecidos', texto] as const,
  imagenes: (productoId: string) => ['productos', 'imagenes', productoId] as const,
} as const;
