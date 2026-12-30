import { Order, ProductCategory, UnitKind } from '../types';

export function fmtCOP(value: number): string {
  const num = Math.round(Number(value) || 0);
  return '$' + num.toLocaleString('es-CO');
}

export function normalizeWaPhone(phone: string): string {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('57') && digits.length >= 12) return digits;
  if (digits.length === 10) return `57${digits}`;
  return digits;
}

export function buildWaLink(phone: string, message: string): string {
  const clean = normalizeWaPhone(phone);
  if (!clean) return '#';
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

export function buildTelLink(phone: string): string {
  const clean = String(phone || '').replace(/\D/g, '');
  return clean ? `tel:${clean}` : '#';
}

export interface ConsolidatedItem {
  key: string;
  nombre: string;
  categoria: Exclude<ProductCategory, 'Combo'>;
  totalCantidadBase: number;
  unidadBase: UnitKind;
  formattedTotal: string;
  secondaryDetail: string;
  fuentes: number;
}

export function formatSupplyAmount(
  totalBase: number,
  unit: UnitKind,
): { formatted: string; secondary: string } {
  if (unit === 'g') {
    const kg = totalBase / 1000;
    const lb = totalBase / 500;
    const kgText = Number.isInteger(kg) ? `${kg} kg` : `${kg.toFixed(2).replace(/\.?0+$/, '')} kg`;
    const lbText = Number.isInteger(lb) ? `${lb} lb` : `${lb.toFixed(1).replace(/\.0$/, '')} lb`;
    return {
      formatted: kg >= 1 ? kgText : `${totalBase} g`,
      secondary: `${lbText} aprox.`,
    };
  }
  if (unit === 'und') {
    // Special egg display (30 eggs = 1 cubeta)
    const cubetas = totalBase / 30;
    const cubText = Number.isInteger(cubetas)
      ? `${cubetas} cubeta${cubetas === 1 ? '' : 's'}`
      : `${cubetas.toFixed(1).replace(/\.0$/, '')} cubetas`;
    return {
      formatted: `${totalBase} und`,
      secondary: cubText,
    };
  }
  if (unit === 'cubeta') {
    return {
      formatted: `${totalBase} cubeta${totalBase === 1 ? '' : 's'}`,
      secondary: `${totalBase * 30} und`,
    };
  }
  if (unit === 'atado') {
    return {
      formatted: `${totalBase} atado${totalBase === 1 ? '' : 's'}`,
      secondary: 'Fresco del día',
    };
  }
  return {
    formatted: `${totalBase} cabeza${totalBase === 1 ? '' : 's'}`,
    secondary: 'Ajo seleccionado',
  };
}

export function consolidateOrdersForCentroabastos(orders: Order[]): ConsolidatedItem[] {
  const map = new Map<
    string,
    {
      key: string;
      nombre: string;
      categoria: Exclude<ProductCategory, 'Combo'>;
      totalCantidadBase: number;
      unidadBase: UnitKind;
      fuentes: number;
    }
  >();

  for (const order of orders) {
    for (const item of order.items) {
      if (item.componentes && item.componentes.length > 0) {
        for (const comp of item.componentes) {
          const prev = map.get(comp.key);
          const addAmount = comp.cantidadBase * item.cantidad;
          if (prev) {
            prev.totalCantidadBase += addAmount;
            prev.fuentes += item.cantidad;
          } else {
            map.set(comp.key, {
              key: comp.key,
              nombre: comp.nombre,
              categoria: comp.categoria,
              totalCantidadBase: addAmount,
              unidadBase: comp.unidadBase,
              fuentes: item.cantidad,
            });
          }
        }
      } else {
        const key = item.supplyKey || `prod_${item.productId}`;
        const unidadBase: UnitKind = item.unidadBase || 'und';
        const cantidadBase = (item.cantidadBase || 1) * item.cantidad;
        const categoria: Exclude<ProductCategory, 'Combo'> =
          item.categoria === 'Combo' ? 'Revuelto' : item.categoria;
        const prev = map.get(key);
        if (prev) {
          prev.totalCantidadBase += cantidadBase;
          prev.fuentes += item.cantidad;
        } else {
          map.set(key, {
            key,
            nombre: item.nombre,
            categoria,
            totalCantidadBase: cantidadBase,
            unidadBase,
            fuentes: item.cantidad,
          });
        }
      }
    }
  }

  const catOrder: Record<Exclude<ProductCategory, 'Combo'>, number> = {
    Revuelto: 1,
    Grano: 2,
    Huevo: 3,
  };

  return Array.from(map.values())
    .map((entry) => {
      const { formatted, secondary } = formatSupplyAmount(
        entry.totalCantidadBase,
        entry.unidadBase,
      );
      return {
        ...entry,
        formattedTotal: formatted,
        secondaryDetail: secondary,
      };
    })
    .sort((a, b) => {
      const diff = catOrder[a.categoria] - catOrder[b.categoria];
      if (diff !== 0) return diff;
      return a.nombre.localeCompare(b.nombre, 'es');
    });
}

export interface PackingLine {
  lineId: string;
  label: string;
  detail: string;
  categoria: Exclude<ProductCategory, 'Combo'> | 'Combo';
}

export function buildOrderPackingLines(order: Order): PackingLine[] {
  const lines: PackingLine[] = [];
  for (const item of order.items) {
    if (item.componentes && item.componentes.length > 0) {
      for (const comp of item.componentes) {
        const { formatted } = formatSupplyAmount(
          comp.cantidadBase * item.cantidad,
          comp.unidadBase,
        );
        lines.push({
          lineId: `${item.productId}__${comp.key}`,
          label: comp.nombre,
          detail: `${formatted} (${item.cantidad}× ${item.nombre})`,
          categoria: comp.categoria,
        });
      }
    } else {
      lines.push({
        lineId: `${item.productId}__single`,
        label: item.nombre,
        detail: `${item.cantidad}× ${item.pesoUnidad}`,
        categoria: item.categoria,
      });
    }
  }
  return lines;
}

export function formatShortDate(ts: number): string {
  try {
    return new Intl.DateTimeFormat('es-CO', {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}
