export type Role = 'vecino' | 'mini_abastos' | 'mensajero' | 'admin';

export type ProductCategory = 'Combo' | 'Revuelto' | 'Grano' | 'Huevo';

export type OrderStatus =
  | 'Pendiente'
  | 'En alistamiento'
  | 'Listo para entrega'
  | 'Entregado';

export type PaymentMethod = 'Nequi' | 'Daviplata' | 'Efectivo al recibir';

export type UnitKind = 'g' | 'und' | 'atado' | 'cabeza' | 'cubeta';

export interface SupplyComponent {
  key: string;
  nombre: string;
  categoria: Exclude<ProductCategory, 'Combo'>;
  cantidadBase: number;
  unidadBase: UnitKind;
  etiqueta: string;
}

export interface Product {
  id: string;
  nombre: string;
  categoria: ProductCategory;
  pesoUnidad: string;
  precioVenta: number;
  costoMayorista: number;
  costoLogistica: number;
  disponible: boolean;
  destacado?: boolean;
  descripcion?: string;
  /** Key used to aggregate loose items with combo components for Centroabastos */
  supplyKey?: string;
  cantidadBase?: number;
  unidadBase?: UnitKind;
  componentes?: SupplyComponent[];
  updatedAt: number;
}

export interface OrderItem {
  productId: string;
  nombre: string;
  categoria: ProductCategory;
  pesoUnidad: string;
  cantidad: number;
  precioVenta: number;
  costoMayorista: number;
  costoLogistica: number;
  supplyKey?: string;
  cantidadBase?: number;
  unidadBase?: UnitKind;
  componentes?: SupplyComponent[];
}

export interface Order {
  id: string;
  codigo: string;
  vecinoNombre: string;
  direccion: string;
  telefono: string;
  metodoPago: PaymentMethod;
  pagoConfirmado: boolean;
  notas: string;
  items: OrderItem[];
  totalVenta: number;
  totalCostoMayorista: number;
  totalLogistica: number;
  utilidadNeta: number;
  estado: OrderStatus;
  checklistEmpaque: Record<string, boolean>;
  createdAt: number;
  updatedAt: number;
  deliveredAt?: number;
}

export interface ProfitSplit {
  compradorCentroabastos: number;
  repartidorMensajero: number;
  miniAbastosEmpaque: number;
  fondoAppCapital: number;
}

export interface PresaleConfig {
  abierta: boolean;
  jornadaNombre: string;
  cierreTexto: string;
  entregaTexto: string;
  nequiNumero: string;
  daviplataNumero: string;
  whatsappCoordinador: string;
  mensajeSector: string;
}

export interface AppState {
  products: Product[];
  orders: Order[];
  config: PresaleConfig;
  profitSplit: ProfitSplit;
  centroabastosChecks: Record<string, boolean>;
}

export const DEFAULT_PROFIT_SPLIT: ProfitSplit = {
  compradorCentroabastos: 30,
  repartidorMensajero: 25,
  miniAbastosEmpaque: 20,
  fondoAppCapital: 25,
};

export const INITIAL_CONFIG: PresaleConfig = {
  abierta: true,
  jornadaNombre: 'Jornada Sábado — El Dorado',
  cierreTexto: 'Viernes 8:00 PM',
  entregaTexto: 'Sábado en la mañana (7:00 AM – 11:30 AM)',
  nequiNumero: '310 555 0198',
  daviplataNumero: '310 555 0198',
  whatsappCoordinador: '573105550198',
  mensajeSector: 'Sector El Dorado, Floridablanca',
};

export const COMBO_VECINO_COMPONENTS: SupplyComponent[] = [
  // Revuelto (10 productos)
  { key: 'papa_comun', nombre: 'Papa común/pastusa', categoria: 'Revuelto', cantidadBase: 2000, unidadBase: 'g', etiqueta: '2 kg (4 lb)' },
  { key: 'papa_criolla', nombre: 'Papa criolla limpia', categoria: 'Revuelto', cantidadBase: 1000, unidadBase: 'g', etiqueta: '1 kg (2 lb)' },
  { key: 'cebolla_cabezona', nombre: 'Cebolla cabezona blanca', categoria: 'Revuelto', cantidadBase: 1000, unidadBase: 'g', etiqueta: '1 kg (2 lb)' },
  { key: 'cebolla_junca', nombre: 'Cebolla junca/larga', categoria: 'Revuelto', cantidadBase: 500, unidadBase: 'g', etiqueta: '500 g (1 lb)' },
  { key: 'tomate_chonto', nombre: 'Tomate chonto', categoria: 'Revuelto', cantidadBase: 1000, unidadBase: 'g', etiqueta: '1 kg (2 lb)' },
  { key: 'platano_verde', nombre: 'Plátano verde/hartón', categoria: 'Revuelto', cantidadBase: 1000, unidadBase: 'g', etiqueta: '1 kg (2 lb)' },
  { key: 'zanahoria', nombre: 'Zanahoria', categoria: 'Revuelto', cantidadBase: 500, unidadBase: 'g', etiqueta: '500 g (1 lb)' },
  { key: 'pimenton', nombre: 'Pimentón', categoria: 'Revuelto', cantidadBase: 250, unidadBase: 'g', etiqueta: '250 g (½ lb)' },
  { key: 'cilantro', nombre: 'Cilantro', categoria: 'Revuelto', cantidadBase: 1, unidadBase: 'atado', etiqueta: '1 atado' },
  { key: 'ajo', nombre: 'Ajo', categoria: 'Revuelto', cantidadBase: 1, unidadBase: 'cabeza', etiqueta: '1 cabeza' },
  // Grano (2 productos)
  { key: 'arroz_excelso', nombre: 'Arroz excelso', categoria: 'Grano', cantidadBase: 1000, unidadBase: 'g', etiqueta: '1 kg (2 lb)' },
  { key: 'lenteja_arveja', nombre: 'Lenteja o arveja seca', categoria: 'Grano', cantidadBase: 500, unidadBase: 'g', etiqueta: '500 g (1 lb)' },
  // Huevo (1 producto)
  { key: 'huevo_rojo_aa', nombre: 'Huevo rojo AA', categoria: 'Huevo', cantidadBase: 15, unidadBase: 'und', etiqueta: '½ cubeta / 15 und' },
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'combo-vecino',
    nombre: 'Combo Vecino',
    categoria: 'Combo',
    pesoUnidad: '13 productos · ~9 kg + ½ cubeta',
    precioVenta: 45000,
    costoMayorista: 32500,
    costoLogistica: 2000,
    disponible: true,
    destacado: true,
    descripcion: 'El mercado básico completo seleccionado en la madrugada en Centroabastos para la semana en El Dorado.',
    componentes: COMBO_VECINO_COMPONENTS,
    updatedAt: Date.now(),
  },
  {
    id: 'rev-papa-pastusa',
    nombre: 'Papa común/pastusa',
    categoria: 'Revuelto',
    pesoUnidad: '2 kg / 4 lb',
    precioVenta: 5500,
    costoMayorista: 3800,
    costoLogistica: 0,
    disponible: true,
    supplyKey: 'papa_comun',
    cantidadBase: 2000,
    unidadBase: 'g',
    updatedAt: Date.now(),
  },
  {
    id: 'rev-papa-criolla',
    nombre: 'Papa criolla limpia',
    categoria: 'Revuelto',
    pesoUnidad: '1 kg / 2 lb',
    precioVenta: 6000,
    costoMayorista: 4200,
    costoLogistica: 0,
    disponible: true,
    supplyKey: 'papa_criolla',
    cantidadBase: 1000,
    unidadBase: 'g',
    updatedAt: Date.now(),
  },
  {
    id: 'rev-cebolla-cabezona',
    nombre: 'Cebolla cabezona blanca',
    categoria: 'Revuelto',
    pesoUnidad: '1 kg / 2 lb',
    precioVenta: 4500,
    costoMayorista: 3000,
    costoLogistica: 0,
    disponible: true,
    supplyKey: 'cebolla_cabezona',
    cantidadBase: 1000,
    unidadBase: 'g',
    updatedAt: Date.now(),
  },
  {
    id: 'rev-cebolla-junca',
    nombre: 'Cebolla junca/larga',
    categoria: 'Revuelto',
    pesoUnidad: '500 g / 1 lb',
    precioVenta: 3000,
    costoMayorista: 2000,
    costoLogistica: 0,
    disponible: true,
    supplyKey: 'cebolla_junca',
    cantidadBase: 500,
    unidadBase: 'g',
    updatedAt: Date.now(),
  },
  {
    id: 'rev-tomate-chonto',
    nombre: 'Tomate chonto',
    categoria: 'Revuelto',
    pesoUnidad: '1 kg / 2 lb',
    precioVenta: 5500,
    costoMayorista: 3800,
    costoLogistica: 0,
    disponible: true,
    supplyKey: 'tomate_chonto',
    cantidadBase: 1000,
    unidadBase: 'g',
    updatedAt: Date.now(),
  },
  {
    id: 'rev-platano-harton',
    nombre: 'Plátano verde/hartón',
    categoria: 'Revuelto',
    pesoUnidad: '1 kg / 2 lb',
    precioVenta: 4800,
    costoMayorista: 3300,
    costoLogistica: 0,
    disponible: true,
    supplyKey: 'platano_verde',
    cantidadBase: 1000,
    unidadBase: 'g',
    updatedAt: Date.now(),
  },
  {
    id: 'rev-zanahoria',
    nombre: 'Zanahoria',
    categoria: 'Revuelto',
    pesoUnidad: '500 g / 1 lb',
    precioVenta: 2800,
    costoMayorista: 1900,
    costoLogistica: 0,
    disponible: true,
    supplyKey: 'zanahoria',
    cantidadBase: 500,
    unidadBase: 'g',
    updatedAt: Date.now(),
  },
  {
    id: 'rev-pimenton',
    nombre: 'Pimentón',
    categoria: 'Revuelto',
    pesoUnidad: '250 g / ½ lb',
    precioVenta: 2500,
    costoMayorista: 1600,
    costoLogistica: 0,
    disponible: true,
    supplyKey: 'pimenton',
    cantidadBase: 250,
    unidadBase: 'g',
    updatedAt: Date.now(),
  },
  {
    id: 'rev-cilantro',
    nombre: 'Cilantro fresco',
    categoria: 'Revuelto',
    pesoUnidad: '1 atado',
    precioVenta: 1800,
    costoMayorista: 1000,
    costoLogistica: 0,
    disponible: true,
    supplyKey: 'cilantro',
    cantidadBase: 1,
    unidadBase: 'atado',
    updatedAt: Date.now(),
  },
  {
    id: 'rev-ajo',
    nombre: 'Ajo',
    categoria: 'Revuelto',
    pesoUnidad: '1 cabeza',
    precioVenta: 2000,
    costoMayorista: 1200,
    costoLogistica: 0,
    disponible: true,
    supplyKey: 'ajo',
    cantidadBase: 1,
    unidadBase: 'cabeza',
    updatedAt: Date.now(),
  },
  {
    id: 'gra-arroz',
    nombre: 'Arroz excelso',
    categoria: 'Grano',
    pesoUnidad: '1 kg / 2 lb',
    precioVenta: 5200,
    costoMayorista: 3900,
    costoLogistica: 0,
    disponible: true,
    supplyKey: 'arroz_excelso',
    cantidadBase: 1000,
    unidadBase: 'g',
    updatedAt: Date.now(),
  },
  {
    id: 'gra-lenteja',
    nombre: 'Lenteja o arveja seca',
    categoria: 'Grano',
    pesoUnidad: '500 g / 1 lb',
    precioVenta: 4200,
    costoMayorista: 3000,
    costoLogistica: 0,
    disponible: true,
    supplyKey: 'lenteja_arveja',
    cantidadBase: 500,
    unidadBase: 'g',
    updatedAt: Date.now(),
  },
  {
    id: 'hue-rojo-aa-media',
    nombre: 'Huevo rojo AA (½ cubeta)',
    categoria: 'Huevo',
    pesoUnidad: '15 und (½ cubeta)',
    precioVenta: 9500,
    costoMayorista: 7200,
    costoLogistica: 0,
    disponible: true,
    supplyKey: 'huevo_rojo_aa',
    cantidadBase: 15,
    unidadBase: 'und',
    updatedAt: Date.now(),
  },
  {
    id: 'hue-rojo-aa-cubeta',
    nombre: 'Huevo rojo AA (Cubeta completa)',
    categoria: 'Huevo',
    pesoUnidad: '30 und (1 cubeta)',
    precioVenta: 18500,
    costoMayorista: 14200,
    costoLogistica: 0,
    disponible: true,
    supplyKey: 'huevo_rojo_aa',
    cantidadBase: 30,
    unidadBase: 'und',
    updatedAt: Date.now(),
  },
];

export const ORDER_STATUS_LIST: OrderStatus[] = [
  'Pendiente',
  'En alistamiento',
  'Listo para entrega',
  'Entregado',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Nequi',
  'Daviplata',
  'Efectivo al recibir',
];

export const CATEGORIES: Array<'Todos' | ProductCategory> = [
  'Todos',
  'Combo',
  'Revuelto',
  'Grano',
  'Huevo',
];
