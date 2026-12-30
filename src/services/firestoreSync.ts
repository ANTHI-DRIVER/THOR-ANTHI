import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { Order, PresaleConfig, Product, ProfitSplit } from '../types';

export type SyncStatus = 'conectando' | 'conectado' | 'fallback';

export interface SyncResult {
  ok: boolean;
  error?: string;
}

const PRODUCTS_COL = 'products';
const ORDERS_COL = 'orders';
const SETTINGS_DOC = ['settings', 'jornada'] as const;

function stripUndefined<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

function formatFsError(err: unknown): string {
  if (err && typeof err === 'object') {
    const code = (err as { code?: string }).code;
    const msg = (err as { message?: string }).message;
    if (code === 'permission-denied') return 'permission-denied';
    return code || msg || String(err);
  }
  return String(err);
}

export function subscribeProducts(
  onData: (products: Product[]) => void,
  onStatus: (status: SyncStatus, error?: string) => void,
): () => void {
  if (!db) {
    onStatus('fallback', 'Firestore no inicializado');
    return () => {};
  }
  try {
    const q = query(collection(db, PRODUCTS_COL), limit(100));
    return onSnapshot(
      q,
      (snapshot) => {
        const list: Product[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as Partial<Product>;
          if (data && data.nombre && data.categoria) {
            list.push({ ...(data as Product), id: data.id || docSnap.id });
          }
        });
        onStatus('conectado');
        // Si la colección aún está vacía en Firestore, mantenemos el catálogo local del Combo Vecino
        if (list.length > 0) {
          onData(list);
        }
      },
      (err) => {
        const code = formatFsError(err);
        console.warn('[THOR por ANTHI] Fallback products (local):', code);
        onStatus('fallback', code);
      },
    );
  } catch (err) {
    const code = formatFsError(err);
    onStatus('fallback', code);
    return () => {};
  }
}

export function subscribeOrders(
  onData: (orders: Order[]) => void,
  onStatus: (status: SyncStatus, error?: string) => void,
): () => void {
  if (!db) {
    onStatus('fallback', 'Firestore no inicializado');
    return () => {};
  }
  try {
    const q = query(collection(db, ORDERS_COL), limit(100));
    return onSnapshot(
      q,
      (snapshot) => {
        const list: Order[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as Partial<Order>;
          if (data && data.codigo && Array.isArray(data.items)) {
            list.push({
              ...(data as Order),
              id: data.id || docSnap.id,
              checklistEmpaque: data.checklistEmpaque || {},
            });
          }
        });
        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        onStatus('conectado');
        onData(list);
      },
      (err) => {
        const code = formatFsError(err);
        console.warn('[THOR por ANTHI] Fallback orders (local):', code);
        onStatus('fallback', code);
      },
    );
  } catch (err) {
    const code = formatFsError(err);
    onStatus('fallback', code);
    return () => {};
  }
}

export function subscribeJornadaSettings(
  onData: (payload: { config?: Partial<PresaleConfig>; profitSplit?: Partial<ProfitSplit> }) => void,
  onStatus: (status: SyncStatus, error?: string) => void,
): () => void {
  if (!db) {
    onStatus('fallback', 'Firestore no inicializado');
    return () => {};
  }
  try {
    const ref = doc(db, SETTINGS_DOC[0], SETTINGS_DOC[1]);
    return onSnapshot(
      ref,
      (docSnap) => {
        onStatus('conectado');
        if (docSnap.exists()) {
          const data = docSnap.data() as {
            config?: Partial<PresaleConfig>;
            profitSplit?: Partial<ProfitSplit>;
          };
          onData(data);
        }
      },
      (err) => {
        const code = formatFsError(err);
        console.warn('[THOR por ANTHI] Fallback settings (local):', code);
        onStatus('fallback', code);
      },
    );
  } catch (err) {
    const code = formatFsError(err);
    onStatus('fallback', code);
    return () => {};
  }
}

export async function saveProductRemote(product: Product): Promise<SyncResult> {
  if (!db) return { ok: false, error: 'Firestore no disponible' };
  try {
    await setDoc(doc(db, PRODUCTS_COL, product.id), stripUndefined(product));
    return { ok: true };
  } catch (err) {
    const error = formatFsError(err);
    console.warn('[THOR por ANTHI] No se pudo guardar producto en Firestore:', error);
    return { ok: false, error };
  }
}

export async function deleteProductRemote(productId: string): Promise<SyncResult> {
  if (!db) return { ok: false, error: 'Firestore no disponible' };
  try {
    await deleteDoc(doc(db, PRODUCTS_COL, productId));
    return { ok: true };
  } catch (err) {
    const error = formatFsError(err);
    console.warn('[THOR por ANTHI] No se pudo eliminar producto en Firestore:', error);
    return { ok: false, error };
  }
}

export async function saveOrderRemote(order: Order): Promise<SyncResult> {
  if (!db) return { ok: false, error: 'Firestore no disponible' };
  try {
    await setDoc(doc(db, ORDERS_COL, order.id), stripUndefined(order));
    return { ok: true };
  } catch (err) {
    const error = formatFsError(err);
    console.warn('[THOR por ANTHI] No se pudo guardar pedido en Firestore:', error);
    return { ok: false, error };
  }
}

export async function patchOrderRemote(
  orderId: string,
  patch: Partial<Order>,
): Promise<SyncResult> {
  if (!db) return { ok: false, error: 'Firestore no disponible' };
  try {
    await updateDoc(doc(db, ORDERS_COL, orderId), stripUndefined(patch));
    return { ok: true };
  } catch (err) {
    const error = formatFsError(err);
    console.warn('[THOR por ANTHI] No se pudo actualizar pedido en Firestore:', error);
    return { ok: false, error };
  }
}

export async function deleteOrderRemote(orderId: string): Promise<SyncResult> {
  if (!db) return { ok: false, error: 'Firestore no disponible' };
  try {
    await deleteDoc(doc(db, ORDERS_COL, orderId));
    return { ok: true };
  } catch (err) {
    const error = formatFsError(err);
    console.warn('[THOR por ANTHI] No se pudo eliminar pedido en Firestore:', error);
    return { ok: false, error };
  }
}

export async function saveJornadaSettingsRemote(payload: {
  config?: PresaleConfig;
  profitSplit?: ProfitSplit;
}): Promise<SyncResult> {
  if (!db) return { ok: false, error: 'Firestore no disponible' };
  try {
    await setDoc(doc(db, SETTINGS_DOC[0], SETTINGS_DOC[1]), stripUndefined(payload), {
      merge: true,
    });
    return { ok: true };
  } catch (err) {
    const error = formatFsError(err);
    console.warn('[THOR por ANTHI] No se pudo guardar configuración en Firestore:', error);
    return { ok: false, error };
  }
}

export async function seedCatalogRemote(
  products: Product[],
  config: PresaleConfig,
  profitSplit: ProfitSplit,
): Promise<SyncResult> {
  const firestore = db;
  if (!firestore) return { ok: false, error: 'Firestore no disponible' };
  try {
    const batch = writeBatch(firestore);
    products.forEach((product) => {
      batch.set(doc(firestore, PRODUCTS_COL, product.id), stripUndefined(product));
    });
    batch.set(
      doc(firestore, SETTINGS_DOC[0], SETTINGS_DOC[1]),
      stripUndefined({ config, profitSplit }),
      { merge: true },
    );
    await batch.commit();
    return { ok: true };
  } catch (err) {
    const error = formatFsError(err);
    console.warn('[THOR por ANTHI] No se pudo subir catálogo inicial:', error);
    return { ok: false, error };
  }
}
