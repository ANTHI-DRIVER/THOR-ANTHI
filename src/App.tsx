import { useCallback, useEffect, useState } from 'react';
import {
  Bike,
  Package,
  ShieldCheck,
  ShoppingBasket,
} from 'lucide-react';
import {
  AppState,
  Order,
  OrderStatus,
  PaymentMethod,
  PresaleConfig,
  Product,
  ProfitSplit,
  Role,
} from './types';
import {
  createSampleOrders,
  getStorageKey,
  loadAppState,
  makeOrderFromCart,
  safeLoadStateWithFallback,
  saveAppState,
  updateOrderStatus,
  updatePresaleConfig,
} from './services/store';
import {
  SyncStatus,
  deleteOrderRemote,
  deleteProductRemote,
  patchOrderRemote,
  saveJornadaSettingsRemote,
  saveOrderRemote,
  saveProductRemote,
  seedCatalogRemote,
  subscribeJornadaSettings,
  subscribeOrders,
  subscribeProducts,
} from './services/firestoreSync';
import { BrandEmblem } from './components/BrandEmblem';
import { VecinoView } from './components/VecinoView';
import { MiniAbastosView } from './components/MiniAbastosView';
import { MensajeroView } from './components/MensajeroView';
import { AdminView } from './components/AdminView';

interface Toast {
  id: number;
  message: string;
  tone: 'ok' | 'warn' | 'err';
}

const ROLE_TABS: Array<{
  id: Role;
  label: string;
  shortLabel: string;
  icon: typeof ShoppingBasket;
}> = [
  { id: 'vecino', label: 'Vecino', shortLabel: 'Vecino', icon: ShoppingBasket },
  { id: 'mini_abastos', label: 'Mini Abastos', shortLabel: 'Mini Abastos', icon: Package },
  { id: 'mensajero', label: 'Mensajero', shortLabel: 'Mensajero', icon: Bike },
  { id: 'admin', label: 'Administrador', shortLabel: 'Admin', icon: ShieldCheck },
];

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [role, setRole] = useState<Role>('vecino');
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('conectando');
  const [syncError, setSyncError] = useState<string | null>(null);

  const persist = useCallback((updater: (prev: AppState) => AppState) => {
    setState((prev) => {
      const next = updater(prev);
      saveAppState(next);
      return next;
    });
  }, []);

  // Inicialización segura + suscripción en tiempo real a Firestore (thor-anthi)
  // con fallback automático al catálogo local del Combo Vecino si hay error o permission-denied.
  useEffect(() => {
    let active = true;
    safeLoadStateWithFallback()
      .then(({ state: loaded }) => {
        if (active) setState(loaded);
      })
      .catch((err) => {
        console.warn('[THOR por ANTHI] Fallback seguro activado:', err);
      });

    const handleStatus = (status: SyncStatus, error?: string) => {
      if (!active) return;
      if (status === 'fallback') {
        setSyncStatus('fallback');
        if (error) setSyncError(error);
      } else if (status === 'conectado') {
        setSyncStatus('conectado');
        setSyncError(null);
      }
    };

    const unsubProducts = subscribeProducts((remoteProducts) => {
      if (!active) return;
      persist((prev) => ({
        ...prev,
        products: remoteProducts,
      }));
    }, handleStatus);

    const unsubOrders = subscribeOrders((remoteOrders) => {
      if (!active) return;
      persist((prev) => ({
        ...prev,
        orders: remoteOrders,
      }));
    }, handleStatus);

    const unsubSettings = subscribeJornadaSettings((remoteSettings) => {
      if (!active) return;
      persist((prev) => ({
        ...prev,
        config: remoteSettings.config
          ? { ...prev.config, ...remoteSettings.config }
          : prev.config,
        profitSplit: remoteSettings.profitSplit
          ? { ...prev.profitSplit, ...remoteSettings.profitSplit }
          : prev.profitSplit,
      }));
    }, handleStatus);

    const onStorage = (e: StorageEvent) => {
      if (e.key === getStorageKey()) {
        setState(loadAppState());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      active = false;
      unsubProducts();
      unsubOrders();
      unsubSettings();
      window.removeEventListener('storage', onStorage);
    };
  }, [persist]);

  const notify = useCallback((message: string, tone: 'ok' | 'warn' | 'err' = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const handleCreateOrder = useCallback(
    (params: {
      cart: Record<string, number>;
      vecinoNombre: string;
      direccion: string;
      telefono: string;
      metodoPago: PaymentMethod;
      notas: string;
    }): Order => {
      const order = makeOrderFromCart({
        ...params,
        products: state.products,
      });
      persist((prev) => ({
        ...prev,
        orders: [order, ...prev.orders],
      }));
      void saveOrderRemote(order);
      return order;
    },
    [state.products, persist],
  );

  const handleUpdateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      const now = Date.now();
      persist((prev) => ({
        ...prev,
        orders: updateOrderStatus(prev.orders, orderId, status),
      }));
      void patchOrderRemote(orderId, {
        estado: status,
        updatedAt: now,
        ...(status === 'Entregado' ? { deliveredAt: now } : {}),
      });
    },
    [persist],
  );

  const handleTogglePackingLine = useCallback(
    (orderId: string, lineId: string) => {
      const current = state.orders.find((o) => o.id === orderId);
      const nextChecks = current
        ? { ...current.checklistEmpaque, [lineId]: !current.checklistEmpaque[lineId] }
        : { [lineId]: true };
      const now = Date.now();
      persist((prev) => ({
        ...prev,
        orders: prev.orders.map((ord) =>
          ord.id === orderId ? { ...ord, checklistEmpaque: nextChecks, updatedAt: now } : ord,
        ),
      }));
      void patchOrderRemote(orderId, { checklistEmpaque: nextChecks, updatedAt: now });
    },
    [state.orders, persist],
  );

  const handleTogglePaymentConfirmed = useCallback(
    (orderId: string) => {
      const current = state.orders.find((o) => o.id === orderId);
      const nextVal = current ? !current.pagoConfirmado : true;
      const now = Date.now();
      persist((prev) => ({
        ...prev,
        orders: prev.orders.map((ord) =>
          ord.id === orderId ? { ...ord, pagoConfirmado: nextVal, updatedAt: now } : ord,
        ),
      }));
      void patchOrderRemote(orderId, { pagoConfirmado: nextVal, updatedAt: now });
    },
    [state.orders, persist],
  );

  const handleDeleteOrder = useCallback(
    (orderId: string) => {
      persist((prev) => ({
        ...prev,
        orders: prev.orders.filter((ord) => ord.id !== orderId),
      }));
      void deleteOrderRemote(orderId);
    },
    [persist],
  );

  const handleToggleCentroCheck = useCallback(
    (key: string) => {
      persist((prev) => ({
        ...prev,
        centroabastosChecks: {
          ...prev.centroabastosChecks,
          [key]: !prev.centroabastosChecks[key],
        },
      }));
    },
    [persist],
  );

  const handleClearCentroChecks = useCallback(() => {
    persist((prev) => ({ ...prev, centroabastosChecks: {} }));
  }, [persist]);

  const handleToggleProductAvailability = useCallback(
    (productId: string) => {
      const existing = state.products.find((p) => p.id === productId);
      if (!existing) return;
      const updated: Product = {
        ...existing,
        disponible: !existing.disponible,
        updatedAt: Date.now(),
      };
      persist((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.id === productId ? updated : p)),
      }));
      void saveProductRemote(updated);
    },
    [state.products, persist],
  );

  const handleUpdateProduct = useCallback(
    (productId: string, patch: Partial<Product>) => {
      const existing = state.products.find((p) => p.id === productId);
      const now = Date.now();
      persist((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, ...patch, updatedAt: now } : p,
        ),
      }));
      if (existing) {
        void saveProductRemote({ ...existing, ...patch, updatedAt: now });
      }
    },
    [state.products, persist],
  );

  const handleAddProduct = useCallback(
    (product: Omit<Product, 'id' | 'updatedAt'>) => {
      const created: Product = {
        ...product,
        id: `prod-${Date.now()}`,
        updatedAt: Date.now(),
      };
      persist((prev) => ({
        ...prev,
        products: [...prev.products, created],
      }));
      void saveProductRemote(created);
    },
    [persist],
  );

  const handleDeleteProduct = useCallback(
    (productId: string) => {
      persist((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== productId),
      }));
      void deleteProductRemote(productId);
    },
    [persist],
  );

  const handleUpdateConfig = useCallback(
    (patch: Partial<PresaleConfig>) => {
      const nextConfig = updatePresaleConfig(state.config, patch);
      persist((prev) => ({
        ...prev,
        config: nextConfig,
      }));
      void saveJornadaSettingsRemote({ config: nextConfig });
    },
    [state.config, persist],
  );

  const handleUpdateProfitSplit = useCallback(
    (profitSplit: ProfitSplit) => {
      persist((prev) => ({
        ...prev,
        profitSplit,
      }));
      void saveJornadaSettingsRemote({ profitSplit });
    },
    [persist],
  );

  const handleSeedCloudCatalog = useCallback(async () => {
    const res = await seedCatalogRemote(state.products, state.config, state.profitSplit);
    if (res.ok) {
      setSyncStatus('conectado');
      setSyncError(null);
      notify('Catálogo Combo Vecino y configuración subidos a Firestore');
    } else {
      setSyncStatus('fallback');
      setSyncError(res.error || 'error');
      notify(`No se pudo escribir en Firestore (${res.error}). Datos activos en modo local.`, 'warn');
    }
  }, [state.products, state.config, state.profitSplit, notify]);

  const handleLoadSampleOrders = useCallback(() => {
    persist((prev) => ({
      ...prev,
      orders: [...createSampleOrders(prev.products), ...prev.orders],
    }));
  }, [persist]);

  const handleResetJornada = useCallback(() => {
    persist((prev) => ({
      ...prev,
      orders: [],
      centroabastosChecks: {},
    }));
  }, [persist]);

  const readyCount = state.orders.filter((o) => o.estado === 'Listo para entrega').length;
  const activeCount = state.orders.filter(
    (o) => o.estado === 'Pendiente' || o.estado === 'En alistamiento',
  ).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7F4] text-slate-900">
      {/* Encabezado limpio (una sola fila) */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto h-full px-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setRole('vecino')}
            className="flex items-center gap-2.5 shrink-0 text-left"
          >
            <BrandEmblem sizeClass="w-9 h-9" />
            <span className="font-display font-extrabold text-base sm:text-lg tracking-tight text-[#14532D] whitespace-nowrap">
              ANTHI Thor
            </span>
          </button>

          {/* Navegación de 4 roles en escritorio */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Roles operativos">
            {ROLE_TABS.map((item) => {
              const active = role === item.id;
              const badge =
                item.id === 'mini_abastos' && activeCount > 0
                  ? ` (${activeCount})`
                  : item.id === 'mensajero' && readyCount > 0
                    ? ` (${readyCount})`
                    : '';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRole(item.id)}
                  className={`min-h-[40px] px-3.5 rounded-lg text-sm font-bold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#14532D] text-white'
                      : 'text-slate-700 hover:bg-emerald-50 hover:text-[#14532D]'
                  }`}
                >
                  {item.label}
                  {badge}
                </button>
              );
            })}
          </nav>

          <div className="text-right shrink-0">
            <span className="text-xs font-bold text-[#16A34A] whitespace-nowrap">
              {state.config.abierta ? 'Preventa abierta' : 'Preventa cerrada'}
            </span>
          </div>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 pt-5">
        {role === 'vecino' && (
          <VecinoView
            products={state.products}
            config={state.config}
            recentOrders={state.orders}
            onCreateOrder={handleCreateOrder}
            onNotify={notify}
          />
        )}
        {role === 'mini_abastos' && (
          <MiniAbastosView
            products={state.products}
            orders={state.orders}
            centroabastosChecks={state.centroabastosChecks}
            onToggleCentroCheck={handleToggleCentroCheck}
            onClearCentroChecks={handleClearCentroChecks}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onTogglePackingLine={handleTogglePackingLine}
            onToggleProductAvailability={handleToggleProductAvailability}
            onNotify={notify}
          />
        )}
        {role === 'mensajero' && (
          <MensajeroView
            orders={state.orders}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onTogglePaymentConfirmed={handleTogglePaymentConfirmed}
            onNotify={notify}
          />
        )}
        {role === 'admin' && (
          <AdminView
            products={state.products}
            orders={state.orders}
            config={state.config}
            profitSplit={state.profitSplit}
            unlocked={adminUnlocked}
            onUnlock={() => setAdminUnlocked(true)}
            onLock={() => setAdminUnlocked(false)}
            onUpdateConfig={handleUpdateConfig}
            onUpdateProfitSplit={handleUpdateProfitSplit}
            onUpdateProduct={handleUpdateProduct}
            onAddProduct={handleAddProduct}
            onDeleteProduct={handleDeleteProduct}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onTogglePaymentConfirmed={handleTogglePaymentConfirmed}
            onDeleteOrder={handleDeleteOrder}
            onLoadSampleOrders={handleLoadSampleOrders}
            onResetJornada={handleResetJornada}
            syncStatus={syncStatus}
            syncError={syncError}
            onSeedCloudCatalog={handleSeedCloudCatalog}
            onNotify={notify}
          />
        )}
      </main>

      {/* Pie de página discreto con emblema oficial */}
      <footer className="hidden md:block border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-6xl mx-auto px-4 py-5 flex items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex items-center gap-2.5">
            <BrandEmblem sizeClass="w-8 h-8" />
            <span>
              <strong className="text-[#14532D]">ANTHI Thor</strong> · Mini Abastos El Dorado, Floridablanca
            </span>
          </div>
          <span>Preventa cerrada · Entregas directas de Centroabastos</span>
        </div>
      </footer>

      {/* Barra inferior fija de 4 roles en móvil (zona del pulgar) */}
      <nav
        aria-label="Navegación de roles"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-4 h-15">
          {ROLE_TABS.map((item) => {
            const Icon = item.icon;
            const active = role === item.id;
            const count =
              item.id === 'mini_abastos'
                ? activeCount
                : item.id === 'mensajero'
                  ? readyCount
                  : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRole(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[48px] transition-colors ${
                  active ? 'text-[#14532D] font-bold' : 'text-slate-500 font-medium'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'text-[#16A34A]' : ''}`} />
                <span className="text-[11px] leading-none whitespace-nowrap">
                  {item.shortLabel}
                  {count > 0 ? ` (${count})` : ''}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Notificaciones breves */}
      <div className="fixed top-16 left-4 right-4 z-50 max-w-md mx-auto flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-xl shadow-lg text-sm font-bold text-center animate-sheet-up ${
              t.tone === 'err'
                ? 'bg-red-700 text-white'
                : t.tone === 'warn'
                  ? 'bg-[#F59E0B] text-slate-950'
                  : 'bg-[#14532D] text-white'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
