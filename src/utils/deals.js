export const badges = [
  "Nuevo",
  "Más vendido",
  "Oferta",
  "Edición limitada",
  "Bajo pedido",
  "Últimas unidades",
  "Agotado",
];
export const defaults = [
  {
    title: "Llaveros 3D",
    subtitle: "Figuras articuladas",
    cta: "Ver colección",
    target: "category:Llavero",
    image: "/urban-bones.webp",
    active: true,
  },
  {
    title: "Envío gratis",
    subtitle: "Desde 6 unidades a toda Guatemala",
    cta: "Explorar catálogo",
    target: "",
    active: true,
    theme: "shipping",
  },
  {
    title: "Hasta 25% menos",
    subtitle: "15% desde 12 y 25% desde 20 unidades en artículos de hasta Q35",
    cta: "Ver productos",
    target: "eligible",
    active: true,
    theme: "discount",
  },
];
export function todayGT(time = Date.now()) {
  return new Date(time - 21600000).toISOString().slice(0, 10);
}
export function activeNow(item, day = todayGT()) {
  return !!item.active && (!item.start || item.start <= day) && (!item.end || item.end >= day);
}
export function soldOut(p) {
  return (
    p.badge === "Agotado" ||
    (p.badge !== "Bajo pedido" &&
      p.stock !== undefined &&
      p.stock !== null &&
      p.stock !== "" &&
      Number(p.stock) <= 0)
  );
}
export const categoryOf = (p) =>
  p.category?.trim().toLowerCase() === "llaveros" ? "Llavero" : p.category?.trim() || "Otros";
export const normalizeCode = (s) =>
  String(s || "")
    .trim()
    .toUpperCase();
export const promoTypes = { percent: "Porcentaje", fixed: "Monto fijo", shipping: "Envío gratis" };
