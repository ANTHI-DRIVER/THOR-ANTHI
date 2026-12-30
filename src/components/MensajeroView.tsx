import { useMemo, useState } from 'react';
import { CheckCircle2, MessageCircle, Phone } from 'lucide-react';
import { Order, OrderStatus } from '../types';
import {
  buildTelLink,
  buildWaLink,
  fmtCOP,
  formatShortDate,
} from '../utils/format';

interface MensajeroViewProps {
  orders: Order[];
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onTogglePaymentConfirmed: (orderId: string) => void;
  onNotify: (msg: string, tone?: 'ok' | 'warn' | 'err') => void;
}

export function MensajeroView({
  orders,
  onUpdateOrderStatus,
  onTogglePaymentConfirmed,
  onNotify,
}: MensajeroViewProps) {
  const [showDelivered, setShowDelivered] = useState(false);

  const readyOrders = useMemo(
    () => orders.filter((o) => o.estado === 'Listo para entrega'),
    [orders],
  );

  const deliveredOrders = useMemo(
    () => orders.filter((o) => o.estado === 'Entregado'),
    [orders],
  );

  const cashToCollect = useMemo(
    () =>
      readyOrders
        .filter((o) => o.metodoPago === 'Efectivo al recibir' && !o.pagoConfirmado)
        .reduce((sum, o) => sum + o.totalVenta, 0),
    [readyOrders],
  );

  return (
    <div className="space-y-6 pb-24 md:pb-12">
      {/* Encabezado limpio */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-[#16A34A]">Reparto sector El Dorado</p>
          <h1 className="font-display text-2xl font-extrabold text-[#14532D]">
            Mensajero — Entregas listas
          </h1>
          <p className="text-sm text-slate-600">
            {readyOrders.length} por entregar · {deliveredOrders.length} entregadas
          </p>
        </div>
        <div className="rounded-xl bg-[#F4F7F4] px-4 py-3 sm:text-right">
          <p className="text-xs text-slate-600">Efectivo por recaudar</p>
          <p className="font-mono text-2xl font-bold text-[#14532D] tabular-nums">
            {fmtCOP(cashToCollect)}
          </p>
        </div>
      </section>

      {/* Pedidos Listos para entrega */}
      <section className="space-y-4">
        {readyOrders.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-2">
            <h2 className="font-display text-lg font-bold text-[#14532D]">
              No hay pedidos listos para entrega ahora
            </h2>
            <p className="text-sm text-slate-600">
              Apenas <strong>Mini Abastos</strong> marque un pedido como &ldquo;Listo para entrega&rdquo;, aparecerá aquí para repartir.
            </p>
          </div>
        ) : (
          readyOrders.map((order) => {
            const isCash = order.metodoPago === 'Efectivo al recibir';
            const paid = order.pagoConfirmado;
            const waText = `Hola ${order.vecinoNombre}, soy el mensajero de ANTHI Thor (Mini Abastos El Dorado). Ya voy en camino con tu pedido ${order.codigo} (${fmtCOP(order.totalVenta)}).`;

            return (
              <article
                key={order.id}
                className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[#16A34A]">
                      {order.codigo} · Listo para entrega
                    </p>
                    <h2 className="font-display text-xl font-extrabold text-[#14532D]">
                      {order.vecinoNombre}
                    </h2>
                    <p className="text-base font-semibold text-slate-800">
                      {order.direccion}
                    </p>
                    <p className="text-xs text-slate-600">
                      {order.items.map((it) => `${it.cantidad}× ${it.nombre}`).join(' · ')}
                    </p>
                    {order.notas && (
                      <p className="text-xs font-bold text-amber-800">
                        Nota: {order.notas}
                      </p>
                    )}
                  </div>
                  <div className="sm:text-right shrink-0">
                    <p className="font-mono text-2xl font-bold text-[#14532D] tabular-nums">
                      {fmtCOP(order.totalVenta)}
                    </p>
                    <p className="text-xs text-slate-500">{order.telefono}</p>
                  </div>
                </div>

                {/* Estado de cobro visible */}
                <div
                  className={`rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2 border ${
                    paid
                      ? 'bg-emerald-50 border-[#16A34A] text-[#14532D]'
                      : isCash
                        ? 'bg-amber-50 border-[#F59E0B] text-amber-950'
                        : 'bg-slate-50 border-slate-300 text-slate-800'
                  }`}
                >
                  <div className="text-sm font-bold">
                    {paid
                      ? `Pagado por ${order.metodoPago}`
                      : isCash
                        ? `Por cobrar en efectivo: ${fmtCOP(order.totalVenta)}`
                        : `Verificar pago por ${order.metodoPago}`}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onTogglePaymentConfirmed(order.id);
                      onNotify(
                        paid ? 'Pago marcado como pendiente' : 'Pago confirmado',
                      );
                    }}
                    className="min-h-[38px] px-3 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-800 hover:bg-slate-50"
                  >
                    {paid ? 'Desmarcar pago' : 'Confirmar pago'}
                  </button>
                </div>

                {/* Contacto directo + Acción de un toque */}
                <div className="grid grid-cols-2 gap-2.5">
                  <a
                    href={buildWaLink(order.telefono, waText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[48px] px-3 rounded-xl border border-[#16A34A] bg-emerald-50 hover:bg-emerald-100 text-[#14532D] font-bold text-sm flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>WhatsApp</span>
                  </a>
                  <a
                    href={buildTelLink(order.telefono)}
                    className="min-h-[48px] px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm flex items-center justify-center gap-2"
                  >
                    <Phone className="w-4 h-4 shrink-0" />
                    <span>Llamar</span>
                  </a>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onUpdateOrderStatus(order.id, 'Entregado');
                    onNotify(`${order.codigo} marcado como Entregado`);
                  }}
                  className="w-full min-h-[54px] px-5 rounded-xl bg-[#14532D] hover:bg-green-900 text-white font-bold text-base flex items-center justify-center gap-2 transition-colors"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Marcar Entregado</span>
                </button>
              </article>
            );
          })
        )}
      </section>

      {/* Entregados hoy */}
      {deliveredOrders.length > 0 && (
        <section className="space-y-3">
          <button
            type="button"
            onClick={() => setShowDelivered((v) => !v)}
            className="min-h-[44px] text-sm font-bold text-[#14532D] underline"
          >
            {showDelivered
              ? 'Ocultar pedidos entregados'
              : `Ver pedidos entregados (${deliveredOrders.length})`}
          </button>

          {showDelivered && (
            <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
              {deliveredOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="p-4 flex items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <p className="font-bold text-[#14532D]">
                      {ord.codigo} · {ord.vecinoNombre}
                    </p>
                    <p className="text-xs text-slate-600">
                      {ord.direccion} · {ord.metodoPago} ·{' '}
                      {ord.deliveredAt ? formatShortDate(ord.deliveredAt) : ''}
                    </p>
                  </div>
                  <span className="font-mono font-bold text-[#16A34A] tabular-nums">
                    {fmtCOP(ord.totalVenta)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
