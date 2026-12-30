import { useMemo, useState } from 'react';
import {
  Copy,
  Lock,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_PROFIT_SPLIT,
  ORDER_STATUS_LIST,
  Order,
  OrderStatus,
  PresaleConfig,
  Product,
  ProductCategory,
  ProfitSplit,
} from '../types';
import { recalcSplit } from '../services/store';
import { fmtCOP, formatShortDate } from '../utils/format';

interface AdminViewProps {
  products: Product[];
  orders: Order[];
  config: PresaleConfig;
  profitSplit: ProfitSplit;
  unlocked: boolean;
  onUnlock: () => void;
  onLock: () => void;
  onUpdateConfig: (patch: Partial<PresaleConfig>) => void;
  onUpdateProfitSplit: (split: ProfitSplit) => void;
  onUpdateProduct: (productId: string, patch: Partial<Product>) => void;
  onAddProduct: (product: Omit<Product, 'id' | 'updatedAt'>) => void;
  onDeleteProduct: (productId: string) => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onTogglePaymentConfirmed: (orderId: string) => void;
  onDeleteOrder: (orderId: string) => void;
  onLoadSampleOrders: () => void;
  onResetJornada: () => void;
  syncStatus?: 'conectando' | 'conectado' | 'fallback';
  syncError?: string | null;
  onSeedCloudCatalog?: () => void;
  onNotify: (msg: string, tone?: 'ok' | 'warn' | 'err') => void;
}

const ADMIN_PIN = '2026';

type AdminTab = 'liquidacion' | 'catalogo' | 'pedidos' | 'jornada';

export function AdminView({
  products,
  orders,
  config,
  profitSplit,
  unlocked,
  onUnlock,
  onLock,
  onUpdateConfig,
  onUpdateProfitSplit,
  onUpdateProduct,
  onAddProduct,
  onDeleteProduct,
  onUpdateOrderStatus,
  onTogglePaymentConfirmed,
  onDeleteOrder,
  onLoadSampleOrders,
  onResetJornada,
  syncStatus = 'fallback',
  syncError = null,
  onSeedCloudCatalog,
  onNotify,
}: AdminViewProps) {
  const [pinInput, setPinInput] = useState('');
  const [tab, setTab] = useState<AdminTab>('liquidacion');
  const [confirmReset, setConfirmReset] = useState(false);

  // Add product form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newNombre, setNewNombre] = useState('');
  const [newCategoria, setNewCategoria] = useState<ProductCategory>('Revuelto');
  const [newPeso, setNewPeso] = useState('');
  const [newVenta, setNewVenta] = useState('');
  const [newCosto, setNewCosto] = useState('');
  const [newLogistica, setNewLogistica] = useState('0');

  const deliveredOrders = useMemo(
    () => orders.filter((o) => o.estado === 'Entregado'),
    [orders],
  );

  const deliveredSummary = useMemo(() => {
    const venta = deliveredOrders.reduce((s, o) => s + o.totalVenta, 0);
    const costo = deliveredOrders.reduce((s, o) => s + o.totalCostoMayorista, 0);
    const logistica = deliveredOrders.reduce((s, o) => s + o.totalLogistica, 0);
    const utilidad = deliveredOrders.reduce((s, o) => s + o.utilidadNeta, 0);
    return { venta, costo, logistica, utilidad };
  }, [deliveredOrders]);

  const projectedSummary = useMemo(() => {
    const venta = orders.reduce((s, o) => s + o.totalVenta, 0);
    const costo = orders.reduce((s, o) => s + o.totalCostoMayorista, 0);
    const logistica = orders.reduce((s, o) => s + o.totalLogistica, 0);
    const utilidad = orders.reduce((s, o) => s + o.utilidadNeta, 0);
    return { venta, costo, logistica, utilidad };
  }, [orders]);

  const splitAmounts = useMemo(
    () => recalcSplit(deliveredSummary.utilidad, profitSplit),
    [deliveredSummary.utilidad, profitSplit],
  );

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      setPinInput('');
      onUnlock();
      onNotify('Panel Administrador desbloqueado');
    } else {
      onNotify('PIN incorrecto (PIN piloto: 2026)', 'err');
    }
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const venta = Math.max(100, Number(newVenta) || 0);
    const costo = Math.max(0, Number(newCosto) || 0);
    const logistica = Math.max(0, Number(newLogistica) || 0);
    if (!newNombre.trim() || !newPeso.trim() || venta <= 0) {
      onNotify('Completa nombre, peso/unidad y precio de venta.', 'err');
      return;
    }
    onAddProduct({
      nombre: newNombre.trim(),
      categoria: newCategoria,
      pesoUnidad: newPeso.trim(),
      precioVenta: venta,
      costoMayorista: costo,
      costoLogistica: logistica,
      disponible: true,
      unidadBase: newCategoria === 'Huevo' ? 'und' : 'g',
      cantidadBase: newCategoria === 'Huevo' ? 15 : 500,
    });
    setNewNombre('');
    setNewPeso('');
    setNewVenta('');
    setNewCosto('');
    setNewLogistica('0');
    setShowAddForm(false);
    onNotify('Producto agregado al catálogo');
  };

  const handleCopyLiquidation = async () => {
    const lines = [
      `LIQUIDACIÓN DE JORNADA — ANTHI Thor (Mini Abastos)`,
      `${config.jornadaNombre}`,
      `Pedidos entregados: ${deliveredOrders.length}`,
      ``,
      `Ventas totales: ${fmtCOP(deliveredSummary.venta)}`,
      `Costo mayorista: ${fmtCOP(deliveredSummary.costo)}`,
      `Logística base: ${fmtCOP(deliveredSummary.logistica)}`,
      `Utilidad neta total: ${fmtCOP(deliveredSummary.utilidad)}`,
      ``,
      `REPARTO DE UTILIDAD:`,
      `- Comprador Centroabastos (${profitSplit.compradorCentroabastos}%): ${fmtCOP(splitAmounts.comprador)}`,
      `- Repartidor / Mensajero (${profitSplit.repartidorMensajero}%): ${fmtCOP(splitAmounts.repartidor)}`,
      `- Mini Abastos / Empaque (${profitSplit.miniAbastosEmpaque}%): ${fmtCOP(splitAmounts.miniAbastos)}`,
      `- Fondo App / Capital ANTHI Thor (${profitSplit.fondoAppCapital}%): ${fmtCOP(splitAmounts.fondoApp)}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      onNotify('Liquidación copiada para WhatsApp');
    } catch {
      onNotify('No se pudo copiar automáticamente', 'warn');
    }
  };

  if (!unlocked) {
    return (
      <div className="max-w-md mx-auto py-10 px-2">
        <form
          onSubmit={handlePinSubmit}
          className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 space-y-5 shadow-sm"
        >
          <div className="space-y-1.5 text-center">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-[#14532D] mx-auto flex items-center justify-center">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="font-display text-xl font-extrabold text-[#14532D]">
              Panel Administrador
            </h1>
            <p className="text-sm text-slate-600">
              Control de costos mayoristas, cierre de preventa y liquidación de la jornada.
            </p>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              PIN de acceso
            </label>
            <input
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="PIN piloto: 2026"
              className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 font-mono text-lg text-center tracking-widest focus:outline-none focus:border-[#16A34A]"
            />
          </div>
          <button
            type="submit"
            className="w-full min-h-[50px] rounded-xl bg-[#14532D] hover:bg-green-900 text-white font-bold text-base"
          >
            Ingresar como Administrador
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-24 md:pb-12">
      {/* Cabecera Admin */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[#16A34A]">Control total · {config.jornadaNombre}</p>
            <h1 className="font-display text-2xl font-extrabold text-[#14532D]">
              Administrador — Liquidación y Catálogo
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onUpdateConfig({ abierta: !config.abierta });
                onNotify(
                  config.abierta ? 'Preventa cerrada' : 'Preventa abierta',
                  config.abierta ? 'warn' : 'ok',
                );
              }}
              className={`min-h-[44px] px-4 rounded-xl text-sm font-bold transition-colors ${
                config.abierta
                  ? 'bg-[#F59E0B] hover:bg-amber-600 text-slate-950'
                  : 'bg-[#16A34A] hover:bg-green-700 text-white'
              }`}
            >
              {config.abierta ? 'Cerrar preventa' : 'Abrir preventa'}
            </button>
            <button
              type="button"
              onClick={onLock}
              className="min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Bloquear
            </button>
          </div>
        </div>

        {/* Pestañas Admin */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(
            [
              ['liquidacion', 'Liquidación'],
              ['catalogo', 'Catálogo y costos'],
              ['pedidos', `Pedidos (${orders.length})`],
              ['jornada', 'Config. jornada'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`min-h-[46px] px-3 rounded-xl text-sm font-bold transition-colors whitespace-nowrap ${
                tab === key
                  ? 'bg-[#14532D] text-white'
                  : 'bg-[#F4F7F4] text-[#14532D] hover:bg-emerald-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* TAB 1: LIQUIDACIÓN AUTOMÁTICA */}
      {tab === 'liquidacion' && (
        <section className="space-y-5">
          {/* KPIs principales (solo Entregados) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-1">
              <p className="text-xs text-slate-600">Ventas entregadas</p>
              <p className="font-mono text-2xl font-bold text-[#14532D] tabular-nums">
                {fmtCOP(deliveredSummary.venta)}
              </p>
              <p className="text-xs text-slate-500">
                {deliveredOrders.length} pedido(s) entregado(s)
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-1">
              <p className="text-xs text-slate-600">Costo mayorista</p>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {fmtCOP(deliveredSummary.costo)}
              </p>
              <p className="text-xs text-slate-500">Base Centroabastos</p>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-1">
              <p className="text-xs text-slate-600">Logística base</p>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {fmtCOP(deliveredSummary.logistica)}
              </p>
              <p className="text-xs text-slate-500">$2.000 por Combo Vecino</p>
            </div>
            <div className="rounded-2xl bg-[#14532D] text-white p-4 space-y-1">
              <p className="text-xs text-emerald-200">Utilidad neta total</p>
              <p className="font-mono text-2xl font-bold text-[#F59E0B] tabular-nums">
                {fmtCOP(deliveredSummary.utilidad)}
              </p>
              <p className="text-xs text-emerald-100">
                Proyectada (todos): {fmtCOP(projectedSummary.utilidad)}
              </p>
            </div>
          </div>

          {/* Reparto de utilidad */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#14532D]">
                  Reparto automático de utilidad neta
                </h2>
                <p className="text-xs text-slate-600">
                  Calculado sobre los pedidos en estado <strong>Entregado</strong>. Puedes ajustar los porcentajes.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onUpdateProfitSplit({ ...DEFAULT_PROFIT_SPLIT });
                    onNotify('Porcentajes restaurados a 30 / 25 / 20 / 25');
                  }}
                  className="min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>30/25/20/25</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyLiquidation}
                  className="min-h-[42px] px-4 rounded-xl bg-[#16A34A] hover:bg-green-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar resumen</span>
                </button>
              </div>
            </div>

            {splitAmounts.totalPct !== 100 && (
              <div className="rounded-xl bg-amber-50 border border-[#F59E0B] px-4 py-3 text-sm font-bold text-amber-950">
                Atención: la suma actual de porcentajes es {splitAmounts.totalPct}% (debe ser 100%).
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(
                [
                  {
                    key: 'compradorCentroabastos',
                    title: 'Comprador en Centroabastos',
                    amount: splitAmounts.comprador,
                  },
                  {
                    key: 'repartidorMensajero',
                    title: 'Repartidor (Mensajero)',
                    amount: splitAmounts.repartidor,
                  },
                  {
                    key: 'miniAbastosEmpaque',
                    title: 'Alistamiento y Empaque (Mini Abastos)',
                    amount: splitAmounts.miniAbastos,
                  },
                  {
                    key: 'fondoAppCapital',
                    title: 'Fondo App / Capital (ANTHI Thor)',
                    amount: splitAmounts.fondoApp,
                  },
                ] as const
              ).map((row) => (
                <div
                  key={row.key}
                  className="rounded-xl bg-[#F4F7F4] p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="font-bold text-sm text-[#14532D]">{row.title}</p>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={profitSplit[row.key]}
                        onChange={(e) => {
                          const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                          onUpdateProfitSplit({ ...profitSplit, [row.key]: val });
                        }}
                        className="w-20 min-h-[38px] px-2.5 rounded-lg border border-slate-300 bg-white font-mono text-sm font-bold text-[#14532D] tabular-nums"
                      />
                      <span className="text-sm font-bold text-slate-600">%</span>
                    </div>
                  </div>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-[#14532D] tabular-nums whitespace-nowrap">
                    {fmtCOP(row.amount)}
                  </p>
                </div>
              ))}
            </div>

            {orders.length === 0 && (
              <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-slate-600">
                <span>¿Quieres probar todo el flujo al instante con 3 pedidos de ejemplo?</span>
                <button
                  type="button"
                  onClick={() => {
                    onLoadSampleOrders();
                    onNotify('Se cargaron 3 pedidos de prueba (1 entregado, 1 listo, 1 en alistamiento)');
                  }}
                  className="min-h-[42px] px-4 rounded-xl border border-[#16A34A] text-[#14532D] font-bold text-xs hover:bg-emerald-50 whitespace-nowrap"
                >
                  Cargar pedidos de prueba
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 2: CATÁLOGO, PRECIOS Y COSTOS MAYORISTAS */}
      {tab === 'catalogo' && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <p className="text-sm text-slate-700">
              Los costos mayoristas y la utilidad por unidad solo son visibles en este panel.
            </p>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="min-h-[46px] px-4 rounded-xl bg-[#16A34A] hover:bg-green-700 text-white text-sm font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Agregar producto</span>
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleAddProduct}
              className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-[#14532D]">Nuevo producto o combo</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={newNombre}
                  onChange={(e) => setNewNombre(e.target.value)}
                  placeholder="Nombre (ej. Yuca fresca)"
                  className="min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm"
                />
                <select
                  value={newCategoria}
                  onChange={(e) => setNewCategoria(e.target.value as ProductCategory)}
                  className="min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="Combo">Combo</option>
                  <option value="Revuelto">Revuelto</option>
                  <option value="Grano">Grano</option>
                  <option value="Huevo">Huevo</option>
                </select>
                <input
                  type="text"
                  required
                  value={newPeso}
                  onChange={(e) => setNewPeso(e.target.value)}
                  placeholder="Peso / unidad (ej. 1 kg / 2 lb)"
                  className="min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="number"
                  required
                  min={100}
                  value={newVenta}
                  onChange={(e) => setNewVenta(e.target.value)}
                  placeholder="Precio venta COP"
                  className="min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
                />
                <input
                  type="number"
                  required
                  min={0}
                  value={newCosto}
                  onChange={(e) => setNewCosto(e.target.value)}
                  placeholder="Costo mayorista COP"
                  className="min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
                />
                <input
                  type="number"
                  min={0}
                  value={newLogistica}
                  onChange={(e) => setNewLogistica(e.target.value)}
                  placeholder="Logística COP (0 o 2000)"
                  className="min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="min-h-[46px] px-5 rounded-xl bg-[#14532D] text-white text-sm font-bold"
                >
                  Guardar producto
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="min-h-[46px] px-4 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700"
                >
                  Cancelar
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {products.map((product) => {
              const margen =
                product.precioVenta - product.costoMayorista - product.costoLogistica;
              return (
                <article
                  key={product.id}
                  className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <p className="text-xs text-slate-500">
                        {product.categoria} · {product.pesoUnidad}
                      </p>
                      <h3 className="font-display text-lg font-extrabold text-[#14532D]">
                        {product.nombre}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateProduct(product.id, { disponible: !product.disponible })
                        }
                        className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold border ${
                          product.disponible
                            ? 'bg-emerald-50 border-[#16A34A] text-[#14532D]'
                            : 'bg-red-50 border-red-300 text-red-700'
                        }`}
                      >
                        {product.disponible ? 'Disponible' : 'Agotado'}
                      </button>
                      {product.id !== 'combo-vecino' && (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteProduct(product.id);
                            onNotify(`${product.nombre} eliminado`);
                          }}
                          className="min-h-[40px] min-w-[40px] rounded-xl border border-red-200 text-red-700 hover:bg-red-50 flex items-center justify-center"
                          aria-label={`Eliminar ${product.nombre}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="font-bold text-slate-600">Precio venta (COP)</span>
                      <input
                        type="number"
                        min={0}
                        step={100}
                        value={product.precioVenta}
                        onChange={(e) =>
                          onUpdateProduct(product.id, {
                            precioVenta: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 font-mono text-sm font-bold text-[#14532D] tabular-nums"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-bold text-slate-600">Costo mayorista (COP)</span>
                      <input
                        type="number"
                        min={0}
                        step={100}
                        value={product.costoMayorista}
                        onChange={(e) =>
                          onUpdateProduct(product.id, {
                            costoMayorista: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 font-mono text-sm tabular-nums"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-bold text-slate-600">Logística (COP)</span>
                      <input
                        type="number"
                        min={0}
                        step={100}
                        value={product.costoLogistica}
                        onChange={(e) =>
                          onUpdateProduct(product.id, {
                            costoLogistica: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 font-mono text-sm tabular-nums"
                      />
                    </label>
                    <div className="rounded-xl bg-[#F4F7F4] p-2.5 flex flex-col justify-center">
                      <span className="text-slate-600 font-bold">Utilidad neta / und</span>
                      <span
                        className={`font-mono text-base font-bold tabular-nums ${
                          margen >= 0 ? 'text-[#16A34A]' : 'text-red-700'
                        }`}
                      >
                        {fmtCOP(margen)}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: TODOS LOS PEDIDOS */}
      {tab === 'pedidos' && (
        <section className="space-y-3">
          {orders.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-3">
              <p className="font-display text-lg font-bold text-[#14532D]">
                No hay pedidos en la jornada actual
              </p>
              <button
                type="button"
                onClick={() => {
                  onLoadSampleOrders();
                  onNotify('3 pedidos de prueba cargados');
                }}
                className="min-h-[44px] px-5 rounded-xl bg-[#16A34A] text-white text-sm font-bold"
              >
                Cargar pedidos de prueba
              </button>
            </div>
          ) : (
            orders.map((order) => (
              <article
                key={order.id}
                className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 flex flex-col gap-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#16A34A]">
                      {order.codigo} · {formatShortDate(order.createdAt)}
                    </p>
                    <h3 className="font-display text-base font-extrabold text-[#14532D]">
                      {order.vecinoNombre} — {order.direccion}
                    </h3>
                    <p className="text-xs text-slate-600">
                      Tel: {order.telefono} · {order.metodoPago} ·{' '}
                      {order.items.map((i) => `${i.cantidad}× ${i.nombre}`).join(', ')}
                    </p>
                  </div>
                  <div className="sm:text-right shrink-0">
                    <p className="font-mono text-lg font-bold text-[#14532D] tabular-nums">
                      {fmtCOP(order.totalVenta)}
                    </p>
                    <p className="text-xs font-bold text-[#16A34A] tabular-nums">
                      Utilidad: {fmtCOP(order.utilidadNeta)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={order.estado}
                    onChange={(e) =>
                      onUpdateOrderStatus(order.id, e.target.value as OrderStatus)
                    }
                    className="min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-bold text-[#14532D]"
                  >
                    {ORDER_STATUS_LIST.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => onTogglePaymentConfirmed(order.id)}
                    className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold ${
                      order.pagoConfirmado
                        ? 'bg-emerald-50 border-[#16A34A] text-[#14532D]'
                        : 'bg-amber-50 border-[#F59E0B] text-amber-950'
                    }`}
                  >
                    {order.pagoConfirmado ? 'Pago confirmado' : 'Marcar pagado'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteOrder(order.id);
                      onNotify(`Pedido ${order.codigo} eliminado`);
                    }}
                    className="min-h-[42px] px-3 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-bold"
                  >
                    Eliminar
                  </button>
                </div>
              </article>
            ))
          )}
        </section>
      )}

      {/* TAB 4: CONFIGURACIÓN DE JORNADA */}
      {tab === 'jornada' && (
        <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="text-xs font-bold text-slate-700">Nombre de la jornada</span>
              <input
                type="text"
                value={config.jornadaNombre}
                onChange={(e) => onUpdateConfig({ jornadaNombre: e.target.value })}
                className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-slate-700">Sector</span>
              <input
                type="text"
                value={config.mensajeSector}
                onChange={(e) => onUpdateConfig({ mensajeSector: e.target.value })}
                className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-slate-700">Fecha/hora límite de cierre</span>
              <input
                type="text"
                value={config.cierreTexto}
                onChange={(e) => onUpdateConfig({ cierreTexto: e.target.value })}
                className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-slate-700">Horario de entrega</span>
              <input
                type="text"
                value={config.entregaTexto}
                onChange={(e) => onUpdateConfig({ entregaTexto: e.target.value })}
                className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-slate-700">Número Nequi</span>
              <input
                type="text"
                value={config.nequiNumero}
                onChange={(e) => onUpdateConfig({ nequiNumero: e.target.value })}
                className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-slate-700">Número Daviplata</span>
              <input
                type="text"
                value={config.daviplataNumero}
                onChange={(e) => onUpdateConfig({ daviplataNumero: e.target.value })}
                className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-bold text-slate-700">
                WhatsApp coordinador (con código de país, ej. 573105550198)
              </span>
              <input
                type="text"
                value={config.whatsappCoordinador}
                onChange={(e) => onUpdateConfig({ whatsappCoordinador: e.target.value })}
                className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm font-mono"
              />
            </label>
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-bold text-sm text-slate-900">
                Sincronización Firebase (thor-anthi)
              </p>
              <p className="text-xs text-slate-600">
                {syncStatus === 'conectado'
                  ? 'Conectado en tiempo real a Firestore.'
                  : syncStatus === 'conectando'
                    ? 'Conectando a Firestore (catálogo local activo)...'
                    : `Modo respaldo local activo${syncError ? ` (${syncError})` : ''}.`}
              </p>
            </div>
            {onSeedCloudCatalog && (
              <button
                type="button"
                onClick={onSeedCloudCatalog}
                className="min-h-[44px] px-4 rounded-xl bg-[#16A34A] hover:bg-green-700 text-white text-xs font-bold"
              >
                Subir catálogo inicial a Firestore
              </button>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-bold text-sm text-slate-900">Reiniciar jornada</p>
              <p className="text-xs text-slate-500">
                Borra los pedidos y marcas de compra, manteniendo el catálogo base.
              </p>
            </div>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[44px] px-4 rounded-xl border border-red-300 text-red-700 text-xs font-bold hover:bg-red-50"
              >
                Reiniciar jornada
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetJornada();
                    setConfirmReset(false);
                    onNotify('Jornada reiniciada');
                  }}
                  className="min-h-[44px] px-4 rounded-xl bg-red-600 text-white text-xs font-bold"
                >
                  Confirmar borrado
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-xs font-bold"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
