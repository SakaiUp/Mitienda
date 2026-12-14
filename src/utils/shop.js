export const stages = [
  "Pendiente",
  "Confirmado",
  "En impresión",
  "Preparando paquete",
  "Enviado",
  "Entregado",
  "Cancelado",
];
export const productPath = (id) => "/producto/" + encodeURIComponent(id);
export const trackingPath = (id) => "/pedido#" + id;
export function options(value) {
  const colors = new Map();
  for (const c of Array.isArray(value) ? value : String(value || "").split(",")) {
    const name = String(c).trim();
    if (name) colors.set(name.toLowerCase(), name);
  }
  return [...colors.values()];
}

export function mergeProducts(original, updates = []) {
  const index = new Map(original.map((p) => [p.id, p]));
  for (const p of updates) {
    if (p.removed) index.delete(p.id);
    else index.set(p.id, p);
  }
  return [...index.values()];
}

export function savedIds(key) {
  try {
    const items = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(items) ? items.filter((i) => typeof i === "string" && i) : [];
  } catch {
    return [];
  }
}
export function recentOrders() {
  try {
    return [...new Set([localStorage.getItem("last_order"), ...savedIds("b3d_orders")].filter(Boolean))];
  } catch {
    return [];
  }
}
