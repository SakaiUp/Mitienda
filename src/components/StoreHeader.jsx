import { CONDICIONES } from "../utils/cart";
export default function StoreHeader({
  totals,
  search,
  setSearch,
  isAdmin,
  requirePin,
  logout,
  setCartOpen,
  redes,
  contact,
  onEditSocial,
  categorias,
  categoriaFiltro,
  setCategoriaFiltro,
}) {
  const { cartCount, envioGratis, descuento15, descuento25 } = totals;
  return (
    <>
      {/* Header */}
      <header className="sticky top-0 z-40 bg-gray-950/95 backdrop-blur-md border-b border-gray-800 px-4 py-3">
        <div className="max-w-2xl mx-auto space-y-2">
          {/* Fila 1: Buscador + carrito */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
              <input
                className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-white placeholder-gray-500 text-sm outline-none focus:ring-2 focus:ring-violet-500 transition"
                placeholder="Buscar productos..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {isAdmin && (
              <>
                <button
                  onClick={() => requirePin("add")}
                  className="px-3 py-2 rounded-xl font-bold text-xs text-white bg-gradient-to-r from-violet-500 to-pink-500 hover:opacity-90 transition"
                >
                  + Agregar
                </button>
                <button
                  onClick={logout}
                  className="w-9 h-9 rounded-xl bg-red-900/50 text-red-400 flex items-center justify-center text-sm"
                >
                  🔓
                </button>
              </>
            )}
            {search.toLowerCase() === "admin" && !isAdmin && (
              <button
                onClick={() => {
                  setSearch("");
                  requirePin("add");
                }}
                className="px-3 py-1.5 rounded-xl font-bold text-xs text-white bg-gradient-to-r from-violet-500 to-pink-500"
              >
                Admin 🔐
              </button>
            )}
            <button
              onClick={() => setCartOpen(true)}
              className="relative w-10 h-10 rounded-xl bg-gray-800 hover:bg-gray-700 flex items-center justify-center transition shrink-0"
            >
              <span className="text-xl">🛒</span>
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-pink-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-black">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
          {/* Fila 2: barras */}
          <div className="flex items-center gap-3">
            <div className="flex-1 flex flex-col gap-1">
              <div className="flex items-center gap-1">
                <span className="text-xs text-emerald-400 font-bold shrink-0 w-6">🚚</span>
                <div className="flex-1 h-1.5 rounded-full bg-gray-700 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all duration-500"
                    style={{ width: `${Math.min((cartCount / 6) * 100, 100)}%` }}
                  />
                </div>
                <span className="text-xs text-gray-400 w-14 text-right" translate="no">
                  {envioGratis ? "¡Gratis!" : `${cartCount}/6`}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-xs text-amber-400 font-bold shrink-0 w-6">🎉</span>
                <div className="flex-1 h-1.5 rounded-full bg-gray-700 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amber-400 transition-all duration-500"
                    style={{ width: `${Math.min((cartCount / 12) * 100, 100)}%` }}
                  />
                </div>
                <span className="text-xs text-gray-400 w-14 text-right" translate="no">
                  {descuento15 ? "15%" : descuento25 ? "✓" : cartCount >= 12 ? "—" : `${cartCount}/12`}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-xs text-violet-400 font-bold shrink-0 w-6">🎊</span>
                <div className="flex-1 h-1.5 rounded-full bg-gray-700 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-violet-400 transition-all duration-500"
                    style={{ width: `${Math.min((cartCount / 20) * 100, 100)}%` }}
                  />
                </div>
                <span className="text-xs text-gray-400 w-14 text-right" translate="no">
                  {descuento25 ? "25%" : cartCount >= 20 ? "—" : `${cartCount}/20`}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Hero banner */}
      <div className="bg-gradient-to-r from-violet-900 via-gray-900 to-gray-950 px-4 py-5 border-b border-gray-800">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <img
              src="https://i.imgur.com/b5ixv0j.png"
              alt="B3D Studio"
              className="h-14 w-14 object-contain shrink-0"
            />
            <div className="min-w-0">
              <p className="text-white font-black text-lg leading-tight">
                {redes.bannerTitulo || "Llaveros 3D personalizados"}
              </p>
              <p className="text-gray-400 text-xs mt-0.5">
                {redes.bannerSub || "🚚 6 uds = Envío gratis · 🎉 12 uds = 15% · 🎊 20 uds = 25%"}
              </p>

              <p className="text-gray-300 text-xs mt-1">{CONDICIONES}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {contact && (
              <a
                href={contact}
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-xl bg-gray-800 hover:bg-gray-700 flex items-center justify-center transition"
              >
                <img src="https://i.imgur.com/uZvUAKT.png" className="w-5 h-5 object-contain" />
              </a>
            )}
            {redes.facebook && (
              <a
                href={redes.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-xl bg-gray-800 hover:bg-gray-700 flex items-center justify-center transition"
              >
                <img src="https://i.imgur.com/7QH2a3k.png" className="w-5 h-5 object-contain" />
              </a>
            )}
            {redes.tiktok && (
              <a
                href={redes.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-xl bg-gray-800 hover:bg-gray-700 flex items-center justify-center transition"
              >
                <img src="https://i.imgur.com/ueKiFWH.png" className="w-5 h-5 object-contain" />
              </a>
            )}
            {isAdmin && onEditSocial && (
              <button
                onClick={onEditSocial}
                className="w-9 h-9 rounded-xl bg-gray-800 hover:bg-gray-700 flex items-center justify-center text-sm transition"
              >
                ✏️
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Categorías */}
      {categorias.length > 1 && (
        <div className="sticky top-[120px] sm:top-[128px] z-30 bg-gray-950/95 backdrop-blur-md border-b border-gray-800 px-4 py-2">
          <div
            className="max-w-2xl mx-auto flex gap-2 overflow-x-auto pb-0.5"
            style={{ scrollbarWidth: "none" }}
          >
            {categorias.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoriaFiltro(cat)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition shrink-0 ${categoriaFiltro === cat ? "bg-violet-600 text-white" : "bg-gray-800 text-gray-400 hover:bg-gray-700"}`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
