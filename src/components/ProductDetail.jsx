import { options } from "../utils/shop";
import Gallery from "./Gallery";
import { soldOut } from "../utils/deals";
import { CONDICIONES } from "../utils/cart";
import { useState } from "react";
export default function ProductDetail({
  productoDetalle,
  setProductoDetalle,

  setCartOpen,
  cartCount,
  changeProductQty,
  getQty,
  addToCart,
}) {
  const [fotoActiva, setFotoActiva] = useState(0);

  const p = productoDetalle;
  const choices = options(p.colors);
  const [selected, pick] = useState("");
  const [copied, mark] = useState(false);
  async function share() {
    try {
      if (navigator.share) return await navigator.share({ title: p.name, url: location.href });
      await navigator.clipboard.writeText(location.href);
      mark(true);
    } catch (e) {
      if (e.name !== "AbortError") window.prompt("Copia este enlace", location.href);
    }
  }
  const fotos = [p.imageUrl, p.foto2, p.foto3, p.foto4].filter(Boolean);

  return (
    <div className="detail fixed inset-0 z-50 bg-gray-950 flex flex-col overflow-y-auto">
      <div className="sticky top-0 z-10 flex items-center gap-3 px-4 py-3 bg-gray-950/95 backdrop-blur-md border-b border-gray-800">
        <button
          aria-label="Volver al catálogo"
          onClick={() => setProductoDetalle(null)}
          className="w-9 h-9 rounded-xl bg-gray-800 hover:bg-gray-700 flex items-center justify-center transition text-lg"
        >
          ←
        </button>
        <h2 className="font-black text-base truncate flex-1">{p.name}</h2>
        <button
          className="px-3 py-2 rounded-xl text-xs font-bold bg-violet-700 shrink-0"
          onClick={share}
        >
          {copied ? "Copiado ✓" : "Compartir"}
        </button>
        <button
          onClick={() => setCartOpen(true)}
          className="relative w-9 h-9 rounded-xl bg-gray-800 flex items-center justify-center"
        >
          🛒
          {cartCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-pink-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-black">
              {cartCount}
            </span>
          )}
        </button>
      </div>

      <div className="boundary detail-grid py-6 pb-24">
        <div className="space-y-4">
          <div
            className={`bg-[#18161f] rounded-2xl overflow-hidden h-64 sm:h-96 flex items-center justify-center`}
          >
            {fotos.length > 0 ? (
              <Gallery fotos={fotos} name={p.name} index={fotoActiva} select={setFotoActiva} />
            ) : (
              <span className="text-8xl">{p.emoji || "🛍️"}</span>
            )}
          </div>
          {fotos.length > 1 && (
            <div className="flex gap-2">
              {fotos.map((f, i) => (
                <button
                  key={i}
                  aria-label={"Foto " + (i + 1)}
                  onClick={() => setFotoActiva(i)}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition ${fotoActiva === i ? "border-violet-500" : "border-gray-700"}`}
                >
                  <img src={f} alt="" className="w-full h-full object-contain bg-gray-800" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="bg-gray-900 rounded-2xl p-5 border border-gray-800">
          <div className="flex items-start justify-between mb-1">
            <h1 className="font-black text-xl">{p.name}</h1>
            <span className="text-xs font-bold px-2 py-1 rounded-full bg-violet-900/50 text-violet-400 ml-2 shrink-0">
              {p.category}
            </span>
          </div>
          <p className="font-black text-3xl mb-3" style={{ color: "#ff49a9" }} translate="no">
            Q{parseFloat(p.price).toFixed(2)}
          </p>
          {p.description && <p className="text-sm text-gray-400 mb-2">{p.description}</p>}
          {p.descLarga && <p className="text-sm text-gray-300 mb-3">{p.descLarga}</p>}
          <div className="space-y-2 mb-4">
            {p.dimensiones && (
              <div className="flex items-center gap-2 text-sm px-3 py-2 rounded-xl bg-gray-800">
                <span>📐</span>
                <span className="font-bold">Dimensiones:</span>
                <span className="text-gray-400">{p.dimensiones}</span>
              </div>
            )}
            {p.tiempoEntrega && (
              <div className="flex items-center gap-2 text-sm px-3 py-2 rounded-xl bg-gray-800">
                <span>⏱️</span>
                <span className="font-bold">Tiempo de entrega:</span>
                <span className="text-gray-400">{p.tiempoEntrega}</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-sm px-3 py-2 rounded-xl bg-gray-800">
              <span>📦</span>
              <span className="font-bold">Stock:</span>
              <span className="text-gray-400">
                {soldOut(p)
                  ? "Agotado"
                  : p.badge === "Bajo pedido"
                    ? "Bajo pedido"
                    : p.stock != null
                      ? p.stock + " disponibles"
                      : "Consultar disponibilidad"}
              </span>
            </div>
          </div>
          {choices.length > 0 && (
            <fieldset className="mb-5">
              <legend className="font-bold mb-2">Elige un color</legend>
              <div className="flex flex-wrap gap-2">
                {choices.map((c) => (
                  <button
                    key={c}
                    aria-pressed={selected === c}
                    onClick={() => pick(c)}
                    className={
                      "text-sm px-4 py-2 border rounded-xl " +
                      (selected === c ? "bg-violet-700 border-white" : "border-gray-600 bg-gray-800")
                    }
                  >
                    {selected === c ? "✓ " : ""}
                    {c}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <div className="rounded-xl p-3 mb-4 bg-gray-800 space-y-1">
            <p className="text-emerald-400 font-bold text-sm">🚚 6 unidades: Envío gratis</p>
            <p className="text-amber-400 font-bold text-sm">
              🎉 12–19 unidades: Envío gratis + 15% descuento
            </p>
            <p className="text-violet-400 font-bold text-sm">
              🎊 20+ unidades: Envío gratis + 25% descuento
            </p>
            <p className="text-xs text-gray-300">{CONDICIONES}</p>
          </div>
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-gray-800 mb-3">
            <span className="text-sm font-bold text-gray-400">Cantidad:</span>
            <div className="flex items-center gap-3">
              <button
                onClick={() => changeProductQty(p.id, -1)}
                className="w-8 h-8 rounded-xl bg-gray-700 hover:bg-gray-600 font-black flex items-center justify-center"
              >
                −
              </button>
              <span className="font-black text-lg w-8 text-center">{getQty(p.id)}</span>
              <button
                onClick={() => changeProductQty(p.id, 1)}
                className="w-8 h-8 rounded-xl bg-gray-700 hover:bg-gray-600 font-black flex items-center justify-center"
              >
                +
              </button>
            </div>
          </div>
          <button
            disabled={soldOut(p) || (choices.length > 0 && !choices.includes(selected))}
            onClick={() => {
              addToCart(p, selected);
              setProductoDetalle(null);
            }}
            className={`disabled:opacity-50 w-full py-3 rounded-xl text-white font-black text-lg gradient hover:opacity-90 active:scale-95 transition`}
          >
            {soldOut(p) ? "Agotado" : "Agregar al carrito 🛒"}
          </button>
        </div>
      </div>
    </div>
  );
}
