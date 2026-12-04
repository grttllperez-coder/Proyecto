
import { supabase } from './supabase';

import {
  stores as visualStores,
  promotions as visualPromotions,
  localSpaces as visualSpaces,
  restaurants as visualRestaurants,
  services as visualServices,
  type Store,
  type Promotion,
  type LocalSpace,
  type Restaurant,
  type ServiceItem,
  type Category
} from '../data';

export let stores: Store[] = [];
export let promotions: Promotion[] = [];
export let localSpaces: LocalSpace[] = [];
export let restaurants: Restaurant[] = [];
export let services: ServiceItem[] = [];

const photo = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=800&h=520&fit=crop&auto=format`;

const categoryPhotos: Record<Category, string> = {
  moda: '1441986300917-64674bd600d8',
  tecnologia: '1610945415295-d9bbf067e59c',
  entretenimiento: '1489599849927-2ee91cede3ba',
  belleza: '1522338242992-e1a54906a8da',
  servicios: '1556742049-0cfed4f6a45d',
  hogar: '1555041469-a586c61ea9bc',
  supermercado: '1542838132-92c53300491e',
  restaurantes: '1514190051997-0f6f39ca5cde'
};

const placeholder = photo(categoryPhotos.servicios);
const spacePhoto = photo('1497366216548-37526070297c');

const normalize = (value: string = '') =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();

function category(value: string): Category {
  const mapping: Record<string, Category> = {
    moda: 'moda',
    tecnologia: 'tecnologia',
    entretenimiento: 'entretenimiento',
    belleza: 'belleza',
    servicios: 'servicios',
    hogar: 'hogar',
    supermercado: 'supermercado',
    restaurantes: 'restaurantes',
    departamental: 'hogar'
  };

  return mapping[normalize(value)] ?? 'servicios';
}

function servicePhoto(type: string) {
  const t = normalize(type);

  return photo(
    t.includes('telefon')
      ? '1512499617640-c74ae3a79d37'
      : t.includes('farmacia')
      ? '1631549916768-4119b2e5f926'
      : t.includes('optica')
      ? '1607116782093-e6bd84e49932'
      : t.includes('banc')
      ? '1541354329998-f4d9a9f9297f'
      : t.includes('belleza')
      ? '1560066984-138daaa5b620'
      : categoryPhotos.servicios
  );
}

function formatPrice(value: number | string | null) {
  if (value === null || value === undefined) {
    return 'Consultar precio';
  }

  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return 'Consultar precio';
  }

  return amount.toLocaleString('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0
  }) + ' MXN/mes';
}

export async function cargarCatalogo() {

  // Modo de demostración sin Supabase
  if (!supabase) {
    stores = structuredClone(visualStores);
    promotions = structuredClone(visualPromotions);
    localSpaces = structuredClone(visualSpaces);
    restaurants = structuredClone(visualRestaurants);
    services = structuredClone(visualServices);

    try {
      const saved = JSON.parse(
        localStorage.getItem('tezontle-demo-catalog-v3') || 'null'
      );

      if (saved) {
        stores = saved.stores ?? stores;
        promotions = saved.promotions ?? promotions;
        localSpaces = saved.localSpaces ?? localSpaces;
        restaurants = saved.restaurants ?? restaurants;
        services = saved.services ?? services;
      }
    } catch {
      console.warn('Se utilizará el catálogo inicial.');
    }

    return;
  }

  // Conexión con Supabase
  const client = supabase;

  const tables = [
    'tiendas',
    'promociones',
    'locales',
    'restaurantes',
    'servicios'
  ];

  const results = await Promise.all([
    client.from('tiendas')
      .select('*')
      .eq('activa', true)
      .order('id'),

    client.from('promociones')
      .select('*')
      .eq('activa', true)
      .eq('publicada', true)
      .order('id'),

    client.from('locales')
      .select('*')
      .eq('publicado', true)
      .order('id'),

    client.from('restaurantes')
      .select('*')
      .eq('activo', true)
      .order('id'),

    client.from('servicios')
      .select('*')
      .eq('activo', true)
      .order('id')
  ]);

  results.forEach((result, index) => {
    if (result.error) {
      throw new Error(
        `${tables[index]}: ${result.error.message}`
      );
    }
  });

  const [
    shopRows,
    promoRows,
    spaceRows,
    restaurantRows,
    serviceRows
  ] = results.map(result => result.data ?? []);

  // TIENDAS

  const newStores: Store[] = shopRows.map(r => {
    const cat = category(r.categoria);

    return {
      id: String(r.id),
      name: r.nombre,
      category: cat,
      description: r.descripcion ?? '',
      local: r.local ?? 'Por confirmar',
      floor: r.piso,
      image: r.imagen || photo(categoryPhotos[cat]),
      gallery: r.galeria ?? [],
      hours: r.horario ?? 'Por confirmar',
      phone: r.telefono ?? '',
      website: r.sitio_web ?? undefined,
      tags: r.etiquetas ?? [],
      mapX: r.map_x ?? -1,
      mapY: r.map_y ?? -1,
      featured: r.destacada ?? false
    };
  });

  // PROMOCIONES

  const newPromotions: Promotion[] = promoRows
    .filter(r =>
      newStores.some(s => s.id === String(r.tienda_id))
    )
    .map(r => {

      const shop = newStores.find(
        s => s.id === String(r.tienda_id)
      );

      return {
        id: String(r.id),
        title: r.titulo,
        storeId: String(r.tienda_id),
        storeName: shop?.name ?? '',
        category: shop?.category ?? 'servicios',
        description: r.descripcion ?? '',
        discount: r.descuento ?? '',
        validUntil: r.vigencia ?? 'Sin vigencia comercial',
        image: r.imagen || shop?.image || placeholder,
        terms: r.terminos ?? 'Condiciones por confirmar.'
      };
    });

  // LOCALES COMERCIALES

  const newSpaces: LocalSpace[] = spaceRows.map(r => ({
    id: String(r.id),
    code: r.codigo,
    area: Number(r.area_m2),
    dimensions: r.dimensiones ?? 'Por confirmar',
    floor: r.piso,
    zone: r.zona ?? 'Por confirmar',
    features: r.caracteristicas ?? [],
    price: formatPrice(r.precio_mensual),
    status: r.estado,
    image: r.imagen || spacePhoto,
    gallery: r.galeria ?? [],
    description: r.descripcion ?? '',
    mapX: r.map_x ?? -1,
    mapY: r.map_y ?? -1
  }));

  // RESTAURANTES

  const newRestaurants: Restaurant[] = restaurantRows.map(r => ({
    id: String(r.id),
    name: r.nombre,
    subcategory: r.tipo,
    description: r.descripcion ?? '',
    local: r.local ?? 'Por confirmar',
    floor: r.piso,
    image: r.imagen || photo(categoryPhotos.restaurantes),
    hours: r.horario ?? 'Por confirmar',
    phone: r.telefono ?? '',
    priceRange: r.rango_precio ?? 'Por confirmar',
    tags: r.etiquetas ?? [],
    featured: r.destacado ?? false
  }));

  // SERVICIOS

  const newServices: ServiceItem[] = serviceRows.map(r => ({
    id: String(r.id),
    name: r.nombre,
    subcategory: r.tipo,
    description: r.descripcion ?? '',
    local: r.local ?? 'Por confirmar',
    floor: r.piso,
    image: r.imagen || servicePhoto(r.tipo),
    hours: r.horario ?? 'Por confirmar',
    phone: r.telefono ?? '',
    tags: r.etiquetas ?? []
  }));

  // Actualizar catálogo

  stores = newStores;
  promotions = newPromotions;
  localSpaces = newSpaces;
  restaurants = newRestaurants;
  services = newServices;

  console.info('Catálogo conectado a Supabase', {
    tiendas: stores.length,
    promociones: promotions.length,
    locales: localSpaces.length,
    restaurantes: restaurants.length,
    servicios: services.length
  });
}

// Guardar cambios únicamente en modo demostración

export function guardarDemo() {
  if (supabase) {
    return;
  }

  localStorage.setItem(
    'tezontle-demo-catalog-v3',
    JSON.stringify({
      stores,
      promotions,
      localSpaces,
      restaurants,
      services
    })
  );
}
