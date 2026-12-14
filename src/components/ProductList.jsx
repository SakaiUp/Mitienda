import { COLORS } from "../colors";
import FeedStatus from "./FeedStatus";
export default function ProductList({
  catalog,
  filtered,
  search,
  isAdmin,
  requirePin,
  setProductoDetalle,
  getQty,
  changeProductQty,
  addToCart,
  categoriaFiltro,
}) {
  return (
    <>
      {/* Lista de productos */}
      <main className="max-w-2xl mx-auto px-4 py-4 space-y-3">
        <FeedStatus feed={catalog} label="el catálogo" />
        {catalog.status === "ready" &&
          (filtered.length === 0 ? (
            <div className="text-center py-20">
              <div className="text-5xl">{search ? "🔍" : "📦"}</div>
              <p className="mt-3 text-lg font-bold text-gray-400">
                {search
                  ? `Sin resultados para "${search}"`
                  : categoriaFiltro !== "Todos"
                    ? "Sin productos en esta categoría."
                    : "No hay productos aún."}
              </p>
              {isAdmin && !search && (
                <button
                  onClick={() => requirePin("add")}
                  className="mt-4 px-6 py-3 bg-violet-600 text-white font-black rounded-xl hover:opacity-90 transition"
                >
                  + Agregar primer producto
                </button>
              )}
            </div>
          ) : (
            filtered.map((product, i) => {
              const color = COLORS[i % COLORS.length];
              return (
                <div
                  key={product.id}
                  className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden hover:border-gray-600 transition-all duration-200 active:scale-98"
                >
                  <div
                    className="flex gap-3 p-3"
                    onClick={() => {
                      setProductoDetalle(product);
                    }}
                  >
                    {/* Foto */}
                    <div className="w-28 h-28 shrink-0 bg-gray-900 flex items-center justify-center overflow-hidden">
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <span className="text-4xl">{product.emoji || "🛍️"}</span>
                      )}
                    </div>
                    {/* Info */}
                    <div className="flex-1 min-w-0 py-1">
                      <span className="text-xs text-violet-400 font-bold">{product.category}</span>
                      <h3 className="font-black text-sm leading-tight mt-0.5 mb-1">{product.name}</h3>
                      {product.description && (
                        <p className="text-xs text-gray-400 line-clamp-2 mb-2">{product.description}</p>
                      )}
                      <div className="flex items-center justify-between">
                        <span
                          className="font-black text-lg"
                          style={{ color: color.accent }}
                          translate="no"
                        >
                          Q{parseFloat(product.price).toFixed(2)}
                        </span>
                        <span className="text-xs text-gray-500">Stock: {product.stock}</span>
                      </div>
                    </div>
                  </div>
                  {/* Acciones */}
                  <div className={`flex items-center gap-2 px-3 pb-3`}>
                    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gray-800`}>
                      <button
                        onClick={() => changeProductQty(product.id, -1)}
                        className="text-gray-400 hover:text-white font-black text-lg leading-none"
                      >
                        −
                      </button>
                      <span className="font-black text-sm w-5 text-center" translate="no">
                        {getQty(product.id)}
                      </span>
                      <button
                        onClick={() => changeProductQty(product.id, 1)}
                        className="text-gray-400 hover:text-white font-black text-lg leading-none"
                      >
                        +
                      </button>
                    </div>
                    <button
                      onClick={() => addToCart(product)}
                      className={`flex-1 py-2 rounded-xl text-white font-black text-sm bg-gradient-to-r ${color.bg} hover:opacity-90 active:scale-95 transition`}
                    >
                      Agregar 🛒
                    </button>
                    {isAdmin && (
                      <>
                        <button
                          onClick={() => requirePin({ type: "edit", p: product })}
                          className="w-9 h-9 rounded-xl bg-gray-800 hover:bg-gray-700 flex items-center justify-center text-sm transition"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => requirePin({ type: "delete", id: product.id })}
                          className="w-9 h-9 rounded-xl bg-red-900/40 hover:bg-red-900/60 text-red-400 flex items-center justify-center text-sm transition"
                        >
                          🗑
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          ))}
      </main>
    </>
  );
}
