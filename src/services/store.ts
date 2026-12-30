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

function sanitizeProduct(raw: unknown): Product | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<Product>;
  if (!p.id || !p.nombre || !p.categoria) return null;
  const validCategories = new Set(['Combo', 'Revuelto', 'Grano', 'Huevo']);
  if (!validCategories.has(p.categoria)) return null;
  return {
    id: String(p.id),
    nombre: String(p.nombre),
    categoria: p.categoria,
    pesoUnidad: String(p.pesoUnidad || 'Unidad'),
    precioVenta: Number.isFinite(Number(p.precioVenta)) ? Number(p.precioVenta) : 0,
    costoMayorista: Number.isFinite(Number(p.costoMayorista)) ? Number(p.costoMayorista) : 0,
    costoLogistica: Number.isFinite(Number(p.costoLogistica)) ? Number(p.costoLogistica) : 0,
    disponible: typeof p.disponible === 'boolean' ? p.disponible : true,
    destacado: Boolean(p.destacado),
    descripcion: p.descripcion ? String(p.descripcion) : undefined,
    supplyKey: p.supplyKey ? String(p.supplyKey) : undefined,
    cantidadBase: Number.isFinite(Number(p.cantidadBase)) ? Number(p.cantidadBase) : undefined,
    unidadBase: p.unidadBase,
    componentes: Array.isArray(p.componentes) ? p.componentes : undefined,
    updatedAt: Number.isFinite(Number(p.updatedAt)) ? Number(p.updatedAt) : Date.now(),
  };
}

function sanitizeOrder(raw: unknown): Order | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Partial<Order>;
  if (!o.id || !o.codigo || !Array.isArray(o.items)) return null;
  const validStatuses = new Set(['Pendiente', 'En alistamiento', 'Listo para entrega', 'Entregado']);
  const estado = o.estado && validStatuses.has(o.estado) ? o.estado : 'Pendiente';
  return {
    id: String(o.id),
    codigo: String(o.codigo),
    vecinoNombre: String(o.vecinoNombre || 'Vecino'),
    direccion: String(o.direccion || ''),
    telefono: String(o.telefono || ''),
    metodoPago:
      o.metodoPago === 'Daviplata' || o.metodoPago === 'Efectivo al recibir'
        ? o.metodoPago
        : 'Nequi',
    pagoConfirmado: Boolean(o.pagoConfirmado),
    notas: String(o.notas || ''),
    items: o.items.filter((it) => it && typeof it === 'object' && it.productId),
    totalVenta: Number.isFinite(Number(o.totalVenta)) ? Number(o.totalVenta) : 0,
    totalCostoMayorista: Number.isFinite(Number(o.totalCostoMayorista))
      ? Number(o.totalCostoMayorista)
      : 0,
    totalLogistica: Number.isFinite(Number(o.totalLogistica)) ? Number(o.totalLogistica) : 0,
    utilidadNeta: Number.isFinite(Number(o.utilidadNeta)) ? Number(o.utilidadNeta) : 0,
    estado,
    checklistEmpaque:
      o.checklistEmpaque && typeof o.checklistEmpaque === 'object' ? o.checklistEmpaque : {},
    createdAt: Number.isFinite(Number(o.createdAt)) ? Number(o.createdAt) : Date.now(),
    updatedAt: Number.isFinite(Number(o.updatedAt)) ? Number(o.updatedAt) : Date.now(),
    deliveredAt: Number.isFinite(Number(o.deliveredAt)) ? Number(o.deliveredAt) : undefined,
  };
}

export function loadAppState(): AppState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return defaultState();
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return defaultState();
    const data = parsed as Partial<AppState>;

    const sanitizedProducts = Array.isArray(data.products)
      ? data.products.map(sanitizeProduct).filter((p): p is Product => p !== null)
      : [];

    // Ensure Combo Vecino fallback is always available if catalog is empty or corrupted
    const hasCombo = sanitizedProducts.some((p) => p.categoria === 'Combo');
    const products =
      sanitizedProducts.length === 0
        ? INITIAL_PRODUCTS.map((p) => ({ ...p }))
        : hasCombo
          ? sanitizedProducts
          : [{ ...INITIAL_PRODUCTS[0] }, ...sanitizedProducts];

    const orders = Array.isArray(data.orders)
      ? data.orders.map(sanitizeOrder).filter((o): o is Order => o !== null)
      : [];

    const configObj =
      data.config && typeof data.config === 'object' ? data.config : {};
    const splitObj =
      data.profitSplit && typeof data.profitSplit === 'object' ? data.profitSplit : {};
    const checksObj =
      data.centroabastosChecks && typeof data.centroabastosChecks === 'object'
        ? data.centroabastosChecks
        : {};

    return {
      products,
      orders,
      config: { ...INITIAL_CONFIG, ...configObj },
      profitSplit: { ...DEFAULT_PROFIT_SPLIT, ...splitObj },
      centroabastosChecks: checksObj,
    };
  } catch (err) {
    console.warn('[ANTHI Thor] Fallback a datos locales de Combo Vecino:', err);
    return defaultState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // ignore quota errors
  }
}

export async function safeLoadStateWithFallback(): Promise<{
  state: AppState;
  source: 'local';
  warning?: string;
}> {
  try {
    // Firebase/Firestore permanece desactivado hasta que el usuario lo active;
    // cualquier fallo o ausencia de red hace fallback seguro al catálogo local del Combo Vecino.
    const state = loadAppState();
    return { state, source: 'local' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn('[ANTHI Thor] Fallo inicializando datos, usando Combo Vecino local:', msg);
    return {
      state: defaultState(),
      source: 'local',
      warning: msg,
    };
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
