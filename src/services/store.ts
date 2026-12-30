import {
  AppState,
  DEFAULT_PROFIT_SPLIT,
  INITIAL_CONFIG,
  INITIAL_PRODUCTS,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PresaleConfig,
  Product,
  ProfitSplit,
} from '../types';

const STORAGE_KEY = 'anthi_thor_mini_abastos_v1';
const NEIGHBOR_PREF_KEY = 'anthi_thor_neighbor_pref_v1';

export interface NeighborPref {
  nombre: string;
  direccion: string;
  telefono: string;
  metodoPago: PaymentMethod;
}

export function loadNeighborPref(): NeighborPref {
  try {
    const raw = localStorage.getItem(NEIGHBOR_PREF_KEY);
    if (!raw) {
      return {
        nombre: '',
        direccion: '',
        telefono: '',
        metodoPago: 'Nequi',
      };
    }
    const parsed = JSON.parse(raw) as Partial<NeighborPref>;
    return {
      nombre: parsed.nombre || '',
      direccion: parsed.direccion || '',
      telefono: parsed.telefono || '',
      metodoPago: parsed.metodoPago || 'Nequi',
    };
  } catch {
    return { nombre: '', direccion: '', telefono: '', metodoPago: 'Nequi' };
  }
}

export function saveNeighborPref(pref: NeighborPref): void {
  try {
    localStorage.setItem(NEIGHBOR_PREF_KEY, JSON.stringify(pref));
  } catch {
    // ignore storage errors
  }
}

function defaultState(): AppState {
  return {
    products: INITIAL_PRODUCTS.map((p) => ({ ...p })),
    orders: [],
    config: { ...INITIAL_CONFIG },
    profitSplit: { ...DEFAULT_PROFIT_SPLIT },
    centroabastosChecks: {},
  };
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const products =
      Array.isArray(parsed.products) && parsed.products.length > 0
        ? parsed.products
        : INITIAL_PRODUCTS.map((p) => ({ ...p }));
    return {
      products,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      config: { ...INITIAL_CONFIG, ...(parsed.config || {}) },
      profitSplit: { ...DEFAULT_PROFIT_SPLIT, ...(parsed.profitSplit || {}) },
      centroabastosChecks: parsed.centroabastosChecks || {},
    };
  } catch {
    return defaultState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function getStorageKey(): string {
  return STORAGE_KEY;
}

export function makeOrderFromCart(params: {
  cart: Record<string, number>;
  products: Product[];
  vecinoNombre: string;
  direccion: string;
  telefono: string;
  metodoPago: PaymentMethod;
  notas: string;
}): Order {
  const items: OrderItem[] = [];
  for (const [productId, qty] of Object.entries(params.cart)) {
    if (qty <= 0) continue;
    const product = params.products.find((p) => p.id === productId);
    if (!product) continue;
    items.push({
      productId: product.id,
      nombre: product.nombre,
      categoria: product.categoria,
      pesoUnidad: product.pesoUnidad,
      cantidad: qty,
      precioVenta: product.precioVenta,
      costoMayorista: product.costoMayorista,
      costoLogistica: product.costoLogistica,
      supplyKey: product.supplyKey,
      cantidadBase: product.cantidadBase,
      unidadBase: product.unidadBase,
      componentes: product.componentes,
    });
  }

  const totalVenta = items.reduce((s, it) => s + it.precioVenta * it.cantidad, 0);
  const totalCostoMayorista = items.reduce(
    (s, it) => s + it.costoMayorista * it.cantidad,
    0,
  );
  const totalLogistica = items.reduce(
    (s, it) => s + it.costoLogistica * it.cantidad,
    0,
  );
  const utilidadNeta = totalVenta - totalCostoMayorista - totalLogistica;

  const now = Date.now();
  const suffix = String(now).slice(-4);
  const rand = String(Math.floor(10 + Math.random() * 89));

  return {
    id: `ord-${now}-${rand}`,
    codigo: `MA-${suffix}`,
    vecinoNombre: params.vecinoNombre.trim(),
    direccion: params.direccion.trim(),
    telefono: params.telefono.trim(),
    metodoPago: params.metodoPago,
    pagoConfirmado: false,
    notas: params.notas.trim(),
    items,
    totalVenta,
    totalCostoMayorista,
    totalLogistica,
    utilidadNeta,
    estado: 'Pendiente',
    checklistEmpaque: {},
    createdAt: now,
    updatedAt: now,
  };
}

export function createSampleOrders(products: Product[]): Order[] {
  const combo = products.find((p) => p.id === 'combo-vecino') || INITIAL_PRODUCTS[0];
  const tomate = products.find((p) => p.id === 'rev-tomate-chonto');
  const huevoCubeta = products.find((p) => p.id === 'hue-rojo-aa-cubeta');

  const o1 = makeOrderFromCart({
    cart: { [combo.id]: 1, ...(tomate ? { [tomate.id]: 1 } : {}) },
    products,
    vecinoNombre: 'Martha Lucía Gómez',
    direccion: 'Calle 105 # 28-14, Casa 2',
    telefono: '3154428810',
    metodoPago: 'Nequi',
    notas: 'Por favor tomate no tan maduro.',
  });
  o1.codigo = 'MA-101';
  o1.pagoConfirmado = true;
  o1.estado = 'Listo para entrega';

  const o2 = makeOrderFromCart({
    cart: { [combo.id]: 2 },
    products,
    vecinoNombre: 'Jorge Iván Prada',
    direccion: 'Carrera 29 # 104-20, Apto 302',
    telefono: '3128903345',
    metodoPago: 'Efectivo al recibir',
    notas: 'Llamar al timbre del 302.',
  });
  o2.codigo = 'MA-102';
  o2.estado = 'En alistamiento';

  const o3 = makeOrderFromCart({
    cart: { [combo.id]: 1, ...(huevoCubeta ? { [huevoCubeta.id]: 1 } : {}) },
    products,
    vecinoNombre: 'Claudia Patricia Díaz',
    direccion: 'Calle 106 # 27-08',
    telefono: '3186021190',
    metodoPago: 'Daviplata',
    notas: '',
  });
  o3.codigo = 'MA-103';
  o3.pagoConfirmado = true;
  o3.estado = 'Entregado';
  o3.deliveredAt = Date.now() - 1000 * 60 * 35;

  return [o1, o2, o3];
}

export function recalcSplit(
  utilidadNeta: number,
  split: ProfitSplit,
): {
  comprador: number;
  repartidor: number;
  miniAbastos: number;
  fondoApp: number;
  totalPct: number;
} {
  const totalPct =
    split.compradorCentroabastos +
    split.repartidorMensajero +
    split.miniAbastosEmpaque +
    split.fondoAppCapital;
  return {
    comprador: Math.round((utilidadNeta * split.compradorCentroabastos) / 100),
    repartidor: Math.round((utilidadNeta * split.repartidorMensajero) / 100),
    miniAbastos: Math.round((utilidadNeta * split.miniAbastosEmpaque) / 100),
    fondoApp: Math.round((utilidadNeta * split.fondoAppCapital) / 100),
    totalPct,
  };
}

export function updateOrderStatus(
  orders: Order[],
  orderId: string,
  estado: OrderStatus,
): Order[] {
  return orders.map((order) => {
    if (order.id !== orderId) return order;
    return {
      ...order,
      estado,
      updatedAt: Date.now(),
      deliveredAt: estado === 'Entregado' ? Date.now() : order.deliveredAt,
    };
  });
}

export function updatePresaleConfig(
  current: PresaleConfig,
  patch: Partial<PresaleConfig>,
): PresaleConfig {
  return { ...current, ...patch };
}
