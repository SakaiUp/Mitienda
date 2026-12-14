import { initializeApp, getApps } from "firebase/app";
import { getFirestore, doc, getDoc } from "firebase/firestore/lite";
import { firebaseConfig, defaults } from "../src/services/config.js";
import { resolveCart, totals } from "../src/utils/cart.js";
import { whatsappUrl } from "../src/services/whatsapp.js";
import { stages } from "../src/utils/shop.js";

export function check(condition, message = "Datos incorrectos.", status = 400) {
  if (!condition) throw Object.assign(new Error(message), { status, publicMessage: message });
}
export async function currentItems(lines, edits) {
  const db = getFirestore(getApps()[0] || initializeApp(firebaseConfig));
  const ids = [...new Set(lines.map((i) => i.id))];
  const products = await Promise.all(
    ids.map(async (id) => {
      const edit = edits.products?.find((p) => p.id === id);
      if (edit) return edit.removed ? null : edit;
      const snap = await getDoc(doc(db, "productos", id));
      return snap.exists() ? { ...snap.data(), id } : null;
    }),
  );
  const social = edits.social ?? (await getDoc(doc(db, "config", "redes"))).data() ?? defaults;
  return { products: products.filter(Boolean), contact: whatsappUrl(social.whatsapp) };
}

export function validateOrder({ items, customer, id }) {
  check(
    /^\d{13}-[a-f0-9-]{36}$/.test(id) &&
      Math.abs(9999999999999 - Number(id.slice(0, 13)) - Date.now()) < 86400000,
    "Actualiza la página y vuelve a pedir.",
  );
  validateItems(items);
  validateCustomer(customer);
}
export function validateItems(items) {
  check(
    Array.isArray(items) && items.length > 0 && items.length <= 50,
    "Revisa los productos del pedido.",
  );
  for (const item of items)
    check(
      typeof item?.id === "string" &&
        item.id.length > 0 &&
        !item.id.includes("/") &&
        item.id.length < 160 &&
        Number.isSafeInteger(item.qty) &&
        item.qty > 0 &&
        item.qty <= 9999 &&
        Number.isFinite(item.price),
    );
}
function validateCustomer(customer) {
  for (const key of [
    "clienteNombre",
    "clienteDireccion",
    "clienteCelular",
    "clienteNota",
    "metodoPago",
  ]) {
    const value = customer?.[key];
    check(
      typeof value === "string" && value.length <= 500 && (key === "clienteNota" || value.trim()),
      "Revisa los datos de entrega (máximo 500 caracteres por campo).",
    );
  }
  check(
    [
      "Transferencia / App bancaria (BAC, BI, Banrural)",
      "Depósito en banco",
      "Zigi",
      "Contra entrega",
    ].includes(customer.metodoPago),
  );
}
export function resolveLines(items, current) {
  const resolved = resolveCart(
    items.map((i) => ({ ...i, previousPrice: i.price })),
    current.products,
  );
  check(
    !resolved.changed.length && !resolved.missing.length,
    "Cambió el catálogo. Revisa el carrito.",
    409,
  );
  return resolved.cart;
}
export function createOrder({ items, customer, id, contact, total }, current, quoteAmounts) {
  const cart = resolveLines(items, current);
  const amounts = quoteAmounts ?? totals(cart, customer.metodoPago);
  check(
    amounts.totalFinal === total && contact && contact === current.contact,
    "Cambió el catálogo o el contacto. Revisa tu carrito y vuelve a intentar.",
    409,
  );
  return {
    id,
    customer,
    items: cart.map(({ id, name, color, price, qty }) => ({
      id,
      name,
      color: color || "",
      price,
      qty,
    })),
    amounts,
    status: stages[0],
    history: [{ status: stages[0], date: new Date().toISOString() }],
    guide: "",
  };
}
