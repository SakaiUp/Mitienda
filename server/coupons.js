import { activeNow, normalizeCode, categoryOf, promoTypes } from "../src/utils/deals.js";
import { totals, PRECIO_MAX_DESCUENTO } from "../src/utils/cart.js";
import { read, write } from "./storage.js";
import { check } from "./orders.js";
const key = "coupons.json";
const cents = (n) => Math.round(Number(n) * 100);
export function validateDates({ start, end }) {
  for (const date of [start, end])
    if (date)
      check(
        /^\d{4}-\d\d-\d\d$/.test(date) &&
          Number.isFinite(Date.parse(date)) &&
          new Date(date).toISOString().startsWith(date),
        "Revisa las fechas.",
      );
  check(!start || !end || start <= end, "El fin debe ser posterior al inicio.");
}
function clean(input) {
  const code = normalizeCode(input.code);
  check(/^[A-Z0-9_-]{3,32}$/.test(code), "Usa de 3 a 32 letras, números, guiones o guiones bajos.");
  check(Object.hasOwn(promoTypes, input.type), "Elige el tipo de cupón.");
  validateDates(input);
  const data = {
    code,
    type: input.type,
    start: input.start || "",
    end: input.end || "",
    active: !!input.active,
    stack: !!input.stack,
    scope: input.scope || "",
  };
  check(
    typeof data.scope === "string" && (!data.scope || /^(category|product):.+/.test(data.scope)),
    "Revisa los productos elegibles.",
  );
  for (const field of ["value", "min", "cap", "limit"]) {
    const value = Number(input[field] || 0);
    check(
      Number.isFinite(value) &&
        value >= 0 &&
        value < 10000000 &&
        /^\d+(\.\d{1,2})?$/.test(String(value)),
      "Revisa los importes del cupón.",
    );
    data[field] = value;
  }
  check(Number.isInteger(data.limit), "El límite de usos debe ser entero.");
  if (data.type !== "shipping")
    check(data.value > 0 && (data.type !== "percent" || data.value <= 100), "Revisa el descuento.");
  return data;
}
export async function manageCoupons(body) {
  const record = await read(key);
  const all = record?.data || [];
  if (body) {
    const item = clean(body);
    const pos = all.findIndex((x) => x.code === item.code);
    check(
      body.edit ? pos >= 0 : pos === -1,
      body.edit ? "El cupón ya no existe." : "El código ya existe. Edítalo desde su ficha.",
      409,
    );
    const uses = all[pos]?.uses || [];
    check(
      !item.limit || item.limit >= uses.length,
      "El límite no puede ser menor que los usos registrados.",
    );
    all[pos < 0 ? all.length : pos] = { ...item, uses };
    await write(key, all, record?.etag);
  }
  return { coupons: all.map(({ uses, ...c }) => ({ ...c, used: uses.length })) };
}

export function discounted(cart, payment, coupon) {
  const base = totals(cart, payment);
  check(coupon && activeNow(coupon), "El cupón no existe o está fuera de vigencia.");
  check(cents(base.cartTotal) >= cents(coupon.min), "Compra mínima de Q" + coupon.min.toFixed(2) + ".");
  const eligible = cart.filter(
    (p) =>
      !coupon.scope ||
      coupon.scope === "product:" + p.id ||
      coupon.scope === "category:" + categoryOf(p),
  );
  check(eligible.length, "El cupón no aplica a los productos del carrito.");
  const shipping = coupon.type === "shipping";
  const stack = coupon.stack;
  const volume = stack ? cents(base.descuentoMonto) : 0;
  const available = cents(base.cartTotal) - volume;
  const eligibleSubtotal = eligible.reduce((sum, p) => sum + cents(p.price) * p.qty, 0);
  const eligibleVolume = stack
    ? Math.round(
        eligible.reduce(
          (sum, p) => sum + (p.price <= PRECIO_MAX_DESCUENTO ? cents(p.price) * p.qty : 0),
          0,
        ) * base.pctDescuento,
      )
    : 0;
  const subtotal = Math.min(available, eligibleSubtotal - eligibleVolume);
  const proposed =
    coupon.type === "fixed" ? cents(coupon.value) : Math.round((subtotal * coupon.value) / 100);
  const amount = shipping ? 0 : Math.min(subtotal, proposed, cents(coupon.cap) || Infinity);
  const saving = shipping ? cents(base.envio + base.contraEntregaExtra) : amount;
  check(saving > 0, shipping ? "Tu pedido ya tiene envío gratis." : "Este cupón no genera ahorro.");
  check(
    stack || saving > cents(base.descuentoMonto),
    "Conservamos el descuento por cantidad porque te conviene más o es igual.",
  );
  const fees = shipping ? 0 : cents(base.envio + base.contraEntregaExtra);
  return {
    ...base,
    ...(!stack ? { descuento15: false, descuento25: false, pctDescuento: 0 } : {}),
    ...(shipping ? { envioGratis: true, envio: 0, contraEntregaExtra: 0 } : {}),
    couponCode: coupon.code,
    couponAmount: amount / 100,
    shippingSaving: shipping ? saving / 100 : 0,
    volumeAmount: volume / 100,
    descuentoMonto: (volume + amount) / 100,
    totalFinal: (available - amount + fees) / 100,
  };
}
export async function quote(code, cart, payment, orderId) {
  const record = await read(key);
  const coupon = record?.data.find((c) => c.code === normalizeCode(code));
  const amounts = discounted(cart, payment, coupon);
  const used = orderId && coupon.uses.includes(orderId);
  check(
    used || !coupon.limit || coupon.uses.length < coupon.limit,
    "Este cupón alcanzó su límite de usos.",
  );
  return {
    amounts,
    async reserve() {
      if (!orderId || used) return;
      coupon.uses.push(orderId);
      await write(key, record.data, record.etag);
    },
  };
}
export async function undoUse(code, id) {
  const record = await read(key);
  const c = record?.data.find((x) => x.code === code);
  if (c?.uses.includes(id)) {
    c.uses = c.uses.filter((entry) => entry !== id);
    await write(key, record.data, record.etag);
  }
}
