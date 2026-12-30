import { useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Copy,
  Package,
  Square,
} from 'lucide-react';
import { Order, OrderStatus, Product } from '../types';
import {
  buildOrderPackingLines,
  consolidateOrdersForCentroabastos,
  fmtCOP,
} from '../utils/format';

interface MiniAbastosViewProps {
  products: Product[];
  orders: Order[];
  centroabastosChecks: Record<string, boolean>;
  onToggleCentroCheck: (key: string) => void;
  onClearCentroChecks: () => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onTogglePackingLine: (orderId: string, lineId: string) => void;
  onToggleProductAvailability: (productId: string) => void;
  onNotify: (msg: string, tone?: 'ok' | 'warn' | 'err') => void;
}

type MiniTab = 'centroabastos' | 'alistamiento' | 'catalogo';

export function MiniAbastosView({
  products,
  orders,
  centroabastosChecks,
  onToggleCentroCheck,
  onClearCentroChecks,
  onUpdateOrderStatus,
  onTogglePackingLine,
  onToggleProductAvailability,
  onNotify,
}: MiniAbastosViewProps) {
  const [tab, setTab] = useState<MiniTab>('centroabastos');
  const [includeDelivered, setIncludeDelivered] = useState(false);
  const [expandedOrderIds, setExpandedOrderIds] = useState<Record<string, boolean>>({});

  const ordersForBuying = useMemo(() => {
    if (includeDelivered) return orders;
    return orders.filter((o) => o.estado !== 'Entregado');
  }, [orders, includeDelivered]);

  const consolidated = useMemo(
    () => consolidateOrdersForCentroabastos(ordersForBuying),
    [ordersForBuying],
  );

  const groupedConsolidated = useMemo(() => {
    return {
      Revuelto: consolidated.filter((i) => i.categoria === 'Revuelto'),
      Grano: consolidated.filter((i) => i.categoria === 'Grano'),
      Huevo: consolidated.filter((i) => i.categoria === 'Huevo'),
    };
  }, [consolidated]);

  const activePackingOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.estado === 'Pendiente' ||
          o.estado === 'En alistamiento' ||
          o.estado === 'Listo para entrega',
      ),
    [orders],
  );

  const pendingCount = orders.filter((o) => o.estado === 'Pendiente').length;
  const packingCount = orders.filter((o) => o.estado === 'En alistamiento').length;
  const readyCount = orders.filter((o) => o.estado === 'Listo para entrega').length;

  const comboCount = useMemo(() => {
    return ordersForBuying.reduce(
      (sum, o) =>
        sum +
        o.items
          .filter((it) => it.categoria === 'Combo')
          .reduce((s, it) => s + it.cantidad, 0),
      0,
    );
  }, [ordersForBuying]);

  const handleCopyBuyingList = async () => {
    if (consolidated.length === 0) {
      onNotify('No hay productos para copiar todavía.', 'warn');
      return;
    }
    const lines: string[] = [
      `LISTA DE COMPRAS CENTROABASTOS — ANTHI Thor (Mini Abastos)`,
      `Pedidos incluidos: ${ordersForBuying.length} (${comboCount} Combo Vecino)`,
      '',
    ];
    (['Revuelto', 'Grano', 'Huevo'] as const).forEach((cat) => {
      const items = groupedConsolidated[cat];
      if (items.length === 0) return;
      lines.push(`${cat.toUpperCase()}:`);
      items.forEach((it) => {
        lines.push(`- ${it.nombre}: ${it.formattedTotal} (${it.secondaryDetail})`);
      });
      lines.push('');
    });

    const text = lines.join('\n');
    try {
      await navigator.clipboard.writeText(text);
      onNotify('Lista para Centroabastos copiada al portapapeles');
    } catch {
      onNotify('No se pudo copiar automáticamente', 'warn');
    }
  };

  const toggleExpand = (orderId: string) => {
    setExpandedOrderIds((prev) => ({ ...prev, [orderId]: !prev[orderId] }));
  };

  return (
    <div className="space-y-6 pb-24 md:pb-12">
      {/* Resumen superior */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-[#16A34A]">Módulo operativo</p>
            <h1 className="font-display text-2xl font-extrabold text-[#14532D]">
              Mini Abastos — Compras y Alistamiento
            </h1>
          </div>
          <p className="text-xs text-slate-600 tabular-nums">
            {pendingCount} pendientes · {packingCount} en alistamiento · {readyCount} listos
          </p>
        </div>

        {/* Navegación interna de pestañas grandes */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setTab('centroabastos')}
            className={`min-h-[48px] px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
              tab === 'centroabastos'
                ? 'bg-[#14532D] text-white'
                : 'bg-[#F4F7F4] text-[#14532D] hover:bg-emerald-100'
            }`}
          >
            <ClipboardList className="w-4 h-4 shrink-0" />
            <span>Compras Centroabastos</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('alistamiento')}
            className={`min-h-[48px] px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
              tab === 'alistamiento'
                ? 'bg-[#14532D] text-white'
                : 'bg-[#F4F7F4] text-[#14532D] hover:bg-emerald-100'
            }`}
          >
            <Package className="w-4 h-4 shrink-0" />
            <span>Alistamiento ({activePackingOrders.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('catalogo')}
            className={`min-h-[48px] px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
              tab === 'catalogo'
                ? 'bg-[#14532D] text-white'
                : 'bg-[#F4F7F4] text-[#14532D] hover:bg-emerald-100'
            }`}
          >
            <CheckSquare className="w-4 h-4 shrink-0" />
            <span>Disponibilidad</span>
          </button>
        </div>
      </section>

      {/* TAB 1: LISTA CONSOLIDADA PARA CENTROABASTOS */}
      {tab === 'centroabastos' && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <p className="text-sm text-slate-700">
                Consolidado de <strong>{ordersForBuying.length}</strong> pedido(s) ·{' '}
                <strong>{comboCount}</strong> Combo(s) Vecino
              </p>
              <button
                type="button"
                onClick={() => setIncludeDelivered((v) => !v)}
                className={`min-h-[38px] px-3 rounded-lg border text-xs font-bold ${
                  includeDelivered
                    ? 'bg-emerald-50 border-[#16A34A] text-[#14532D]'
                    : 'bg-white border-slate-300 text-slate-600'
                }`}
              >
                {includeDelivered ? 'Incluye entregados' : 'Solo pendientes y activos'}
              </button>
            </div>
            <div className="flex items-center gap-2">
              {Object.values(centroabastosChecks).some(Boolean) && (
                <button
                  type="button"
                  onClick={onClearCentroChecks}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Limpiar marcas
                </button>
              )}
              <button
                type="button"
                onClick={handleCopyBuyingList}
                className="min-h-[44px] px-4 rounded-xl bg-[#16A34A] hover:bg-green-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Copy className="w-4 h-4" />
                <span>Copiar para WhatsApp</span>
              </button>
            </div>
          </div>

          {consolidated.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-2">
              <h2 className="font-display text-lg font-bold text-[#14532D]">
                Aún no hay pedidos confirmados para comprar
              </h2>
              <p className="text-sm text-slate-600">
                Cuando los vecinos confirmen su pedido, aquí aparecerá el total exacto en kilos, libras, atados y cubetas.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {(['Revuelto', 'Grano', 'Huevo'] as const).map((cat) => {
                const items = groupedConsolidated[cat];
                if (items.length === 0) return null;
                return (
                  <div
                    key={cat}
                    className="rounded-2xl bg-white border border-slate-200 overflow-hidden"
                  >
                    <div className="px-5 py-3 bg-[#F4F7F4] border-b border-slate-200 flex items-center justify-between">
                      <h2 className="font-display text-base font-extrabold text-[#14532D]">
                        {cat}
                      </h2>
                      <span className="text-xs text-slate-600">{items.length} ítems</span>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {items.map((item) => {
                        const checked = Boolean(centroabastosChecks[item.key]);
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => onToggleCentroCheck(item.key)}
                            className={`w-full min-h-[60px] px-5 py-3 flex items-center justify-between gap-3 text-left transition-colors ${
                              checked ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {checked ? (
                                <CheckSquare className="w-6 h-6 text-[#16A34A] shrink-0" />
                              ) : (
                                <Square className="w-6 h-6 text-slate-400 shrink-0" />
                              )}
                              <div className="min-w-0">
                                <p
                                  className={`font-bold text-sm sm:text-base ${
                                    checked ? 'line-through text-slate-500' : 'text-[#14532D]'
                                  }`}
                                >
                                  {item.nombre}
                                </p>
                                <p className="text-xs text-slate-500">{item.secondaryDetail}</p>
                              </div>
                            </div>
                            <span className="font-mono text-base sm:text-lg font-bold text-[#14532D] tabular-nums whitespace-nowrap">
                              {item.formattedTotal}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: ALISTAMIENTO Y CHECKLIST POR VECINO */}
      {tab === 'alistamiento' && (
        <section className="space-y-4">
          {activePackingOrders.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-2">
              <h2 className="font-display text-lg font-bold text-[#14532D]">
                Todo empacado y sin pedidos pendientes
              </h2>
              <p className="text-sm text-slate-600">
                Los nuevos pedidos aparecerán aquí para armar la bolsa de cada vecino.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {activePackingOrders.map((order) => {
                const lines = buildOrderPackingLines(order);
                const checkedCount = lines.filter(
                  (l) => order.checklistEmpaque[l.lineId],
                ).length;
                const isExpanded =
                  expandedOrderIds[order.id] ?? order.estado !== 'Listo para entrega';

                return (
                  <article
                    key={order.id}
                    className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs"
                  >
                    <div className="p-4 sm:p-5 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-[#16A34A]">
                            {order.codigo} · {order.estado}
                          </p>
                          <h3 className="font-display text-lg font-extrabold text-[#14532D]">
                            {order.vecinoNombre}
                          </h3>
                          <p className="text-sm text-slate-600">{order.direccion}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {order.items.map((it) => `${it.cantidad}× ${it.nombre}`).join(' · ')}
                          </p>
                          {order.notas && (
                            <p className="text-xs font-bold text-amber-800 mt-1">
                              Nota del vecino: {order.notas}
                            </p>
                          )}
                        </div>
                        <div className="sm:text-right shrink-0">
                          <p className="font-mono font-bold text-base text-[#14532D] tabular-nums">
                            {fmtCOP(order.totalVenta)}
                          </p>
                          <p className="text-xs text-slate-600 tabular-nums">
                            Empacado: {checkedCount}/{lines.length}
                          </p>
                        </div>
                      </div>

                      {/* Checklist desplegable de empaque */}
                      <button
                        type="button"
                        onClick={() => toggleExpand(order.id)}
                        className="w-full min-h-[42px] px-3 rounded-xl bg-[#F4F7F4] text-sm font-bold text-[#14532D] flex items-center justify-between"
                      >
                        <span>Ver checklist de empaque ({checkedCount}/{lines.length})</span>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>

                      {isExpanded && (
                        <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                          {lines.map((line) => {
                            const done = Boolean(order.checklistEmpaque[line.lineId]);
                            return (
                              <button
                                key={line.lineId}
                                type="button"
                                onClick={() => onTogglePackingLine(order.id, line.lineId)}
                                className={`w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                                  done ? 'bg-emerald-50/70' : 'bg-white hover:bg-slate-50'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  {done ? (
                                    <Check className="w-5 h-5 text-[#16A34A] shrink-0" />
                                  ) : (
                                    <Square className="w-5 h-5 text-slate-400 shrink-0" />
                                  )}
                                  <span
                                    className={`text-sm ${
                                      done
                                        ? 'line-through text-slate-500'
                                        : 'font-semibold text-slate-900'
                                    }`}
                                  >
                                    {line.label}
                                  </span>
                                </div>
                                <span className="text-xs font-mono text-slate-600 whitespace-nowrap tabular-nums">
                                  {line.detail}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Botones de estado grandes */}
                      <div className="flex flex-col sm:flex-row gap-2 pt-1">
                        {order.estado === 'Pendiente' && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateOrderStatus(order.id, 'En alistamiento');
                              onNotify(`${order.codigo} marcado En alistamiento`);
                            }}
                            className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#F59E0B] hover:bg-amber-600 text-slate-950 font-bold text-sm transition-colors"
                          >
                            Marcar En alistamiento
                          </button>
                        )}
                        {order.estado !== 'Listo para entrega' && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateOrderStatus(order.id, 'Listo para entrega');
                              onNotify(`${order.codigo} listo para el Mensajero`);
                            }}
                            className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#16A34A] hover:bg-green-700 text-white font-bold text-sm transition-colors"
                          >
                            Marcar Listo para entrega
                          </button>
                        )}
                        {order.estado === 'Listo para entrega' && (
                          <div className="w-full min-h-[46px] px-4 rounded-xl bg-emerald-50 border border-[#16A34A] text-[#14532D] font-bold text-sm flex items-center justify-between">
                            <span>Listo y visible para el Mensajero</span>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(order.id, 'En alistamiento')}
                              className="text-xs underline text-slate-600"
                            >
                              Regresar
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: DISPONIBILIDAD RÁPIDA (sin costos mayoristas) */}
      {tab === 'catalogo' && (
        <section className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          {products.map((product) => (
            <div
              key={product.id}
              className="p-4 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-xs text-slate-500">
                  {product.categoria} · {product.pesoUnidad}
                </p>
                <p className="font-bold text-sm sm:text-base text-[#14532D] truncate">
                  {product.nombre}
                </p>
                <p className="font-mono text-sm text-slate-700 tabular-nums">
                  Venta: {fmtCOP(product.precioVenta)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onToggleProductAvailability(product.id);
                  onNotify(
                    `${product.nombre}: ${product.disponible ? 'Agotado' : 'Disponible'}`,
                  );
                }}
                className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors ${
                  product.disponible
                    ? 'bg-emerald-50 border border-[#16A34A] text-[#14532D]'
                    : 'bg-red-50 border border-red-300 text-red-700'
                }`}
              >
                {product.disponible ? 'Disponible' : 'Agotado'}
              </button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
