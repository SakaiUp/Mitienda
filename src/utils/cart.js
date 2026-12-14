import { soldOut } from "./deals.js";
import { options } from "./shop.js";
export const lineKey = ({ id, color }) => JSON.stringify([id, color || ""]);
export const PRECIO_MAX_DESCUENTO = 35;
export const CONDICIONES =
  "Todas las unidades cuentan. El descuento solo aplica a productos de hasta Q35 cada uno.";

// El precio previo permite avisar de cambios. Nunca se usa para cobrar.
export function restoreCart(raw) {
  const items = JSON.parse(raw || "[]");
  if (!Array.isArray(items)) return [];
  const result = new Map();
  for (const item of items) {
    if (typeof item?.id !== "string" || !item.id || !Number.isSafeInteger(item.qty) || item.qty < 1)
      continue;
    const { id, qty } = item;
    const previousPrice = Number(item.previousPrice ?? item.price);
    const variant = typeof item.color === "string" && item.color ? { color: item.color } : {};
    result.set(lineKey(item), {
      ...variant,
      id,
      qty,
      previousPrice: Number.isFinite(previousPrice) ? previousPrice : undefined,
    });
  }
  return [...result.values()];
}

export function resolveCart(items, products) {
  const catalog = new Map(products.map((p) => [p.id, p]));
  const cart = [],
    missing = [],
    changed = [];
  for (const { id, qty, previousPrice, color } of items) {
    const product = catalog.get(id);
    const price = Number(product?.price);
    const choices = options(product?.colors);
    const variant = color ? { color } : {};
    if (
      (choices.length ? !choices.includes(color) : !!color) ||
      !product ||
      soldOut(product) ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      missing.push({ id, qty, ...variant, ...(product ? { name: product.name } : {}) });
      continue;
    }
    const row = { ...product, price, qty, ...variant };
    cart.push(row);
    if (previousPrice !== undefined && previousPrice !== price) changed.push({ ...row, previousPrice });
  }
  return { cart, missing, changed };
}

export function totals(cart, metodoPago) {
  let cartCount = 0,
    subtotal = 0,
    eligible = 0;
  for (const { price, qty } of cart) {
    const amount = Math.round(price * 100) * qty;
    cartCount += qty;
    subtotal += amount;
    if (price <= PRECIO_MAX_DESCUENTO) eligible += amount;
  }
  const rate = cartCount >= 20 ? 25 : cartCount >= 12 ? 15 : 0;
  const discount = Math.round((eligible * rate) / 100);
  const envioGratis = cartCount >= 6;
  const envio = envioGratis || !cartCount ? 0 : 39;
  const contraEntregaExtra = metodoPago === "Contra entrega" && envio ? 4 : 0;
  return {
    cartCount,
    cartTotal: subtotal / 100,
    envioGratis,
    envio,
    contraEntregaExtra,
    descuento15: discount > 0 && rate === 15,
    descuento25: discount > 0 && rate === 25,
    pctDescuento: discount ? rate / 100 : 0,
    descuentoMonto: discount / 100,
    totalFinal: (subtotal - discount + (envio + contraEntregaExtra) * 100) / 100,
  };
}
