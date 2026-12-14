import { Truck, Check } from "lucide-react";
export default function Progress({ totals }) {
  const n = totals.cartCount;
  const target = n < 6 ? 6 : n < 12 ? 12 : 20;
  const rest = target - n;
  const message =
    n >= 20
      ? totals.descuento25
        ? "Envío gratis y 25% en artículos elegibles"
        : "Envío gratis · 25% solo en artículos hasta Q35"
      : (rest === 1 ? "Falta 1 unidad" : "Faltan " + rest + " unidades") +
        " para " +
        (target === 6 ? "envío gratis" : (target === 12 ? "15%" : "25%") + " en artículos de hasta Q35");
  return (
    <div className="progress">
      <Truck size={21} />
      <span>{message}</span>
      <div className="track" aria-hidden="true">
        {Array.from({ length: target }, (_, i) => (
          <i key={i} className={i < n ? "filled" : ""} />
        ))}
      </div>
      <b>{n >= 20 ? <Check size={18} /> : n + "/" + target}</b>
    </div>
  );
}
