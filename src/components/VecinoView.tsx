import { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Minus,
  Plus,
  ShoppingBasket,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  Order,
  PAYMENT_METHODS,
  PaymentMethod,
  PresaleConfig,
  Product,
  ProductCategory,
} from '../types';
import { loadNeighborPref, saveNeighborPref } from '../services/store';
import { buildWaLink, fmtCOP, formatShortDate } from '../utils/format';

interface VecinoViewProps {
  products: Product[];
  config: PresaleConfig;
  recentOrders: Order[];
  onCreateOrder: (params: {
    cart: Record<string, number>;
    vecinoNombre: string;
    direccion: string;
    telefono: string;
    metodoPago: PaymentMethod;
    notas: string;
  }) => Order;
  onNotify: (msg: string, tone?: 'ok' | 'warn' | 'err') => void;
}

export function VecinoView({
  products,
  config,
  recentOrders,
  onCreateOrder,
  onNotify,
}: VecinoViewProps) {
  const [category, setCategory] = useState<'Todos' | ProductCategory>('Todos');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [showComboDetail, setShowComboDetail] = useState(true);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [lastOrder, setLastOrder] = useState<Order | null>(null);

  const initialPref = useMemo(() => loadNeighborPref(), []);
  const [nombre, setNombre] = useState(initialPref.nombre);
  const [direccion, setDireccion] = useState(initialPref.direccion);
  const [telefono, setTelefono] = useState(initialPref.telefono);
  const [metodoPago, setMetodoPago] = useState<PaymentMethod>(initialPref.metodoPago);
  const [notas, setNotas] = useState('');

  const visibleProducts = useMemo(() => {
    if (category === 'Todos') return products;
    return products.filter((p) => p.categoria === category);
  }, [products, category]);

  const comboProduct = useMemo(
    () => products.find((p) => p.categoria === 'Combo' && p.destacado) || products.find((p) => p.categoria === 'Combo'),
    [products],
  );

  const looseProducts = useMemo(() => {
    return visibleProducts.filter((p) => p.id !== comboProduct?.id);
  }, [visibleProducts, comboProduct]);

  const cartLines = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([productId, qty]) => {
        const prod = products.find((p) => p.id === productId);
        return prod ? { product: prod, qty } : null;
      })
      .filter((line): line is { product: Product; qty: number } => line !== null);
  }, [cart, products]);

  const totalItems = useMemo(
    () => cartLines.reduce((sum, l) => sum + l.qty, 0),
    [cartLines],
  );

  const totalPrecio = useMemo(
    () => cartLines.reduce((sum, l) => sum + l.product.precioVenta * l.qty, 0),
    [cartLines],
  );

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) => {
      const next = Math.max(0, (prev[productId] || 0) + delta);
      const copy = { ...prev };
      if (next === 0) delete copy[productId];
      else copy[productId] = next;
      return copy;
    });
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!config.abierta) {
      onNotify('La preventa de esta jornada ya está cerrada.', 'warn');
      return;
    }
    if (cartLines.length === 0) {
      onNotify('Agrega al menos un producto o combo.', 'warn');
      return;
    }
    if (!nombre.trim() || !direccion.trim() || !telefono.trim()) {
      onNotify('Completa tu nombre, dirección y WhatsApp.', 'err');
      return;
    }

    saveNeighborPref({
      nombre: nombre.trim(),
      direccion: direccion.trim(),
      telefono: telefono.trim(),
      metodoPago,
    });

    const created = onCreateOrder({
      cart,
      vecinoNombre: nombre,
      direccion,
      telefono,
      metodoPago,
      notas,
    });

    setCart({});
    setNotas('');
    setCheckoutOpen(false);
    setLastOrder(created);
    onNotify(`Pedido ${created.codigo} confirmado. ¡Gracias vecino!`);
  };

  const copyText = async (val: string, label: string) => {
    try {
      await navigator.clipboard.writeText(val);
      onNotify(`${label} copiado`);
    } catch {
      onNotify(`${label}: ${val}`);
    }
  };

  const groupedCombo = useMemo(() => {
    const comps = comboProduct?.componentes || [];
    return {
      Revuelto: comps.filter((c) => c.categoria === 'Revuelto'),
      Grano: comps.filter((c) => c.categoria === 'Grano'),
      Huevo: comps.filter((c) => c.categoria === 'Huevo'),
    };
  }, [comboProduct]);

  return (
    <div className="space-y-6 pb-28 md:pb-12">
      {/* Aviso de Preventa */}
      <section className="rounded-2xl bg-[#14532D] text-white p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-emerald-200 tracking-wide">
              {config.mensajeSector} · {config.jornadaNombre}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-balance">
              {config.abierta
                ? 'Preventa abierta para este sábado'
                : 'Preventa cerrada por esta jornada'}
            </h1>
            <p className="text-sm text-emerald-100 flex items-center gap-2">
              <Clock className="w-4 h-4 shrink-0 text-[#F59E0B]" />
              <span>
                Cierre de pedidos: <strong className="text-white">{config.cierreTexto}</strong> — Entrega:{' '}
                <strong className="text-white">{config.entregaTexto}</strong>
              </span>
            </p>
          </div>
          <div className="shrink-0 flex flex-wrap gap-2">
            {config.abierta ? (
              <span className="inline-flex items-center px-3.5 py-2 rounded-xl bg-[#16A34A] text-white text-xs font-bold whitespace-nowrap">
                Recibiendo pedidos
              </span>
            ) : (
              <span className="inline-flex items-center px-3.5 py-2 rounded-xl bg-[#F59E0B] text-slate-950 text-xs font-bold whitespace-nowrap">
                Próxima apertura pronto
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Confirmación del último pedido */}
      {lastOrder && (
        <section className="rounded-2xl bg-white border border-emerald-200 p-5 sm:p-6 space-y-4 shadow-sm animate-sheet-up">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-bold text-[#16A34A]">Pedido registrado · {lastOrder.codigo}</p>
              <h2 className="font-display text-xl font-bold text-[#14532D]">
                ¡Listo, {lastOrder.vecinoNombre}!
              </h2>
              <p className="text-sm text-slate-600">
                Estado actual: <strong className="text-slate-900">{lastOrder.estado}</strong> · Entrega en{' '}
                <strong className="text-slate-900">{lastOrder.direccion}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLastOrder(null)}
              className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center"
              aria-label="Cerrar confirmación"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="rounded-xl bg-[#F4F7F4] p-4 space-y-2 text-sm">
            <div className="flex justify-between font-bold text-[#14532D]">
              <span>Total del pedido</span>
              <span className="font-mono tabular-nums text-base">{fmtCOP(lastOrder.totalVenta)}</span>
            </div>
            <p className="text-slate-700">
              Método elegido: <strong>{lastOrder.metodoPago}</strong>
            </p>
            {(lastOrder.metodoPago === 'Nequi' || lastOrder.metodoPago === 'Daviplata') && (
              <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <span className="text-slate-700">
                  Transfiere a {lastOrder.metodoPago}:{' '}
                  <strong className="font-mono text-[#14532D]">
                    {lastOrder.metodoPago === 'Nequi' ? config.nequiNumero : config.daviplataNumero}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      lastOrder.metodoPago === 'Nequi'
                        ? config.nequiNumero
                        : config.daviplataNumero,
                      lastOrder.metodoPago,
                    )
                  }
                  className="min-h-[40px] px-3 rounded-lg bg-white border border-slate-300 text-xs font-bold text-[#14532D] inline-flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copiar número
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <a
              href={buildWaLink(
                config.whatsappCoordinador,
                `Hola ANTHI Thor Mini Abastos, acabo de hacer el pedido ${lastOrder.codigo} a nombre de ${lastOrder.vecinoNombre} (${lastOrder.direccion}) por ${fmtCOP(lastOrder.totalVenta)} (${lastOrder.metodoPago}).`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#16A34A] hover:bg-green-700 text-white font-bold text-sm flex items-center justify-center transition-colors"
            >
              Enviar confirmación por WhatsApp
            </a>
          </div>
        </section>
      )}

      {/* Filtros por categoría */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[44px] px-4 rounded-xl text-sm font-bold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#14532D] text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-emerald-50'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Producto Estrella: Combo Vecino */}
      {comboProduct && (category === 'Todos' || category === 'Combo') && (
        <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-[#B45309]">
                  Producto estrella · {comboProduct.pesoUnidad}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#14532D]">
                  {comboProduct.nombre}
                </h2>
                <p className="text-sm text-slate-600 max-w-2xl">
                  {comboProduct.descripcion}
                </p>
              </div>
              <div className="sm:text-right shrink-0">
                <p className="font-mono text-3xl font-bold text-[#14532D] tabular-nums">
                  {fmtCOP(comboProduct.precioVenta)}
                </p>
                <p className="text-xs text-slate-500">
                  {comboProduct.disponible ? 'Disponible para preventa' : 'Agotado esta jornada'}
                </p>
              </div>
            </div>

            {/* Desglose exacto del combo */}
            <div className="border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setShowComboDetail((v) => !v)}
                className="w-full min-h-[44px] flex items-center justify-between text-sm font-bold text-[#14532D]"
              >
                <span>¿Qué incluye exactamente? ({comboProduct.componentes?.length || 0} productos)</span>
                {showComboDetail ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
              </button>

              {showComboDetail && (
                <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div className="rounded-xl bg-[#F4F7F4] p-4 space-y-2 md:col-span-2">
                    <h3 className="font-bold text-[#14532D]">Revuelto ({groupedCombo.Revuelto.length})</h3>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-slate-700">
                      {groupedCombo.Revuelto.map((item) => (
                        <li key={item.key} className="flex items-start justify-between gap-2 text-xs sm:text-sm">
                          <span>{item.nombre}</span>
                          <span className="font-mono text-slate-500 whitespace-nowrap tabular-nums">
                            {item.etiqueta}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-4">
                    <div className="rounded-xl bg-[#F4F7F4] p-4 space-y-2">
                      <h3 className="font-bold text-[#14532D]">Grano ({groupedCombo.Grano.length})</h3>
                      <ul className="space-y-1.5 text-slate-700">
                        {groupedCombo.Grano.map((item) => (
                          <li key={item.key} className="flex items-start justify-between gap-2 text-xs sm:text-sm">
                            <span>{item.nombre}</span>
                            <span className="font-mono text-slate-500 whitespace-nowrap tabular-nums">
                              {item.etiqueta}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-xl bg-amber-50 p-4 space-y-2">
                      <h3 className="font-bold text-amber-950">Huevo ({groupedCombo.Huevo.length})</h3>
                      <ul className="space-y-1.5 text-amber-950">
                        {groupedCombo.Huevo.map((item) => (
                          <li key={item.key} className="flex items-start justify-between gap-2 text-xs sm:text-sm">
                            <span>{item.nombre}</span>
                            <span className="font-mono whitespace-nowrap tabular-nums">
                              {item.etiqueta}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Acción grande de agregar */}
            <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              {cart[comboProduct.id] ? (
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center rounded-xl border border-[#16A34A] bg-emerald-50">
                    <button
                      type="button"
                      onClick={() => updateQty(comboProduct.id, -1)}
                      className="min-h-[48px] min-w-[48px] flex items-center justify-center text-[#14532D] hover:bg-emerald-100 rounded-l-xl"
                      aria-label="Quitar uno"
                    >
                      <Minus className="w-5 h-5" />
                    </button>
                    <span className="px-4 font-mono text-lg font-bold text-[#14532D] tabular-nums">
                      {cart[comboProduct.id]}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(comboProduct.id, 1)}
                      disabled={!config.abierta || !comboProduct.disponible}
                      className="min-h-[48px] min-w-[48px] flex items-center justify-center text-[#14532D] hover:bg-emerald-100 rounded-r-xl disabled:opacity-40"
                      aria-label="Agregar uno más"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>
                  <span className="text-sm font-bold text-[#14532D] tabular-nums">
                    Subtotal: {fmtCOP(comboProduct.precioVenta * cart[comboProduct.id])}
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!config.abierta || !comboProduct.disponible}
                  onClick={() => updateQty(comboProduct.id, 1)}
                  className="w-full sm:w-auto min-h-[52px] px-7 rounded-xl bg-[#16A34A] hover:bg-green-700 text-white font-bold text-base transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {!comboProduct.disponible
                    ? 'Combo agotado'
                    : !config.abierta
                      ? 'Preventa cerrada'
                      : `Agregar Combo Vecino · ${fmtCOP(comboProduct.precioVenta)}`}
                </button>
              )}
              {totalItems > 0 && (
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(true)}
                  className="min-h-[48px] px-5 rounded-xl bg-[#14532D] hover:bg-green-900 text-white font-bold text-sm whitespace-nowrap"
                >
                  Ir a confirmar ({totalItems})
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Productos sueltos */}
      {looseProducts.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-[#14532D]">
              Productos sueltos para sumar
            </h2>
            <p className="text-xs text-slate-500">{looseProducts.length} productos</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {looseProducts.map((product) => {
              const qty = cart[product.id] || 0;
              return (
                <article
                  key={product.id}
                  className={`rounded-2xl bg-white border p-4 flex flex-col justify-between gap-4 ${
                    product.disponible ? 'border-slate-200' : 'border-slate-200 opacity-60'
                  }`}
                >
                  <div className="space-y-1">
                    <p className="text-xs text-slate-500">
                      {product.categoria} · {product.pesoUnidad}
                    </p>
                    <h3 className="font-display text-base font-bold text-[#14532D]">
                      {product.nombre}
                    </h3>
                    <p className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {fmtCOP(product.precioVenta)}
                    </p>
                  </div>

                  {!product.disponible ? (
                    <span className="text-xs font-bold text-red-700">Agotado esta jornada</span>
                  ) : qty > 0 ? (
                    <div className="flex items-center justify-between rounded-xl border border-[#16A34A] bg-emerald-50">
                      <button
                        type="button"
                        onClick={() => updateQty(product.id, -1)}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#14532D]"
                        aria-label={`Quitar ${product.nombre}`}
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="font-mono font-bold text-[#14532D] tabular-nums">{qty}</span>
                      <button
                        type="button"
                        disabled={!config.abierta}
                        onClick={() => updateQty(product.id, 1)}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#14532D] disabled:opacity-40"
                        aria-label={`Agregar más ${product.nombre}`}
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!config.abierta}
                      onClick={() => updateQty(product.id, 1)}
                      className="w-full min-h-[44px] px-4 rounded-xl bg-[#F4F7F4] hover:bg-emerald-100 text-[#14532D] font-bold text-sm transition-colors disabled:opacity-45"
                    >
                      + Agregar
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Historial rápido de pedidos en esta jornada */}
      {recentOrders.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="font-display text-lg font-bold text-[#14532D]">
            Pedidos registrados en la jornada ({recentOrders.length})
          </h2>
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {recentOrders.slice(0, 6).map((ord) => (
              <div key={ord.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
                <div>
                  <p className="font-bold text-[#14532D]">
                    {ord.codigo} · {ord.vecinoNombre}
                  </p>
                  <p className="text-xs text-slate-600">
                    {ord.direccion} · {formatShortDate(ord.createdAt)} · {ord.metodoPago}
                  </p>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <span className="text-xs font-bold text-slate-700">{ord.estado}</span>
                  <span className="font-mono font-bold text-[#14532D] tabular-nums">
                    {fmtCOP(ord.totalVenta)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Barra flotante de carrito (debajo del nav móvil) */}
      {totalItems > 0 && !checkoutOpen && (
        <div className="fixed bottom-16 md:bottom-5 left-3 right-3 z-30 max-w-2xl mx-auto">
          <button
            type="button"
            onClick={() => setCheckoutOpen(true)}
            className="w-full min-h-[54px] px-5 rounded-2xl bg-[#14532D] hover:bg-green-900 text-white shadow-lg flex items-center justify-between gap-3 transition-transform active:scale-[0.99]"
          >
            <span className="flex items-center gap-2.5 font-bold text-sm sm:text-base">
              <ShoppingBasket className="w-5 h-5 text-[#F59E0B]" />
              <span>Ver carrito ({totalItems})</span>
            </span>
            <span className="font-mono font-bold text-base tabular-nums">
              {fmtCOP(totalPrecio)} · Confirmar
            </span>
          </button>
        </div>
      )}

      {/* Sheet de confirmación sin mapas ni fricción */}
      {checkoutOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCheckoutOpen(false);
          }}
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl md:rounded-2xl bg-white p-5 sm:p-6 space-y-5 animate-sheet-up">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#14532D]">
                  Confirmar pedido
                </h2>
                <p className="text-xs text-slate-600">
                  Entrega: {config.entregaTexto}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center"
                aria-label="Cerrar carrito"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Resumen del carrito */}
            <div className="rounded-xl bg-[#F4F7F4] p-3.5 space-y-2.5">
              {cartLines.map(({ product, qty }) => (
                <div key={product.id} className="flex items-center justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <p className="font-bold text-[#14532D] truncate">{product.nombre}</p>
                    <p className="text-xs text-slate-500">
                      {fmtCOP(product.precioVenta)} c/u
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateQty(product.id, -1)}
                      className="min-h-[36px] min-w-[36px] rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[#14532D]"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono font-bold w-5 text-center tabular-nums">{qty}</span>
                    <button
                      type="button"
                      onClick={() => updateQty(product.id, 1)}
                      className="min-h-[36px] min-w-[36px] rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[#14532D]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              <div className="pt-2 border-t border-slate-200 flex justify-between items-center font-bold text-[#14532D]">
                <span>Total a pagar</span>
                <span className="font-mono text-xl tabular-nums">{fmtCOP(totalPrecio)}</span>
              </div>
            </div>

            {/* Formulario corto y claro */}
            <form onSubmit={handleConfirm} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1">
                  Nombre completo
                </label>
                <input
                  type="text"
                  required
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej. María Fernanda Silva"
                  className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 text-base focus:outline-none focus:border-[#16A34A]"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1">
                  Dirección / Casa / Apto en El Dorado
                </label>
                <input
                  type="text"
                  required
                  value={direccion}
                  onChange={(e) => setDireccion(e.target.value)}
                  placeholder="Ej. Calle 105 # 28-14, Casa 2"
                  className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 text-base focus:outline-none focus:border-[#16A34A]"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1">
                  Teléfono / WhatsApp
                </label>
                <input
                  type="tel"
                  required
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                  placeholder="Ej. 315 442 8810"
                  className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 text-base focus:outline-none focus:border-[#16A34A]"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1.5">
                  Método de pago
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {PAYMENT_METHODS.map((method) => {
                    const active = metodoPago === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setMetodoPago(method)}
                        className={`min-h-[48px] px-3 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors ${
                          active
                            ? 'bg-emerald-50 border-[#16A34A] text-[#14532D]'
                            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {active && <Check className="w-4 h-4 text-[#16A34A] shrink-0" />}
                        <span>{method}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1">
                  Nota opcional (ej. maduración o portería)
                </label>
                <textarea
                  rows={2}
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                  placeholder="Ej. Aguacate o tomate firme, llamar al timbre..."
                  className="w-full p-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#16A34A]"
                />
              </div>

              <button
                type="submit"
                disabled={!config.abierta}
                className="w-full min-h-[54px] px-5 rounded-xl bg-[#16A34A] hover:bg-green-700 text-white font-bold text-base transition-colors disabled:opacity-45"
              >
                Confirmar pedido · {fmtCOP(totalPrecio)}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
