import { useState, useEffect } from "react";
import { useCart } from "./hooks/useCart";
import { useStore } from "./hooks/useStore";
import { whatsappUrl } from "./services/whatsapp";
import StoreHeader from "./components/StoreHeader";
import { productPath, options } from "./utils/shop";
import ProductList from "./components/ProductList";
import ProductDetail from "./components/ProductDetail";
import Cart from "./components/Cart";
import Promotions from "./components/Promotions";
function currentId() {
  try {
    return decodeURIComponent(location.pathname.match(/^\/producto\/([^/]+)/)?.[1] || "");
  } catch {
    return "";
  }
}
export default function Catalogo() {
  const { catalog, social } = useStore();
  const products = catalog.data;
  const redes = social.data;
  const contact = social.status === "ready" ? whatsappUrl(redes.whatsapp) : "";
  const [cartOpen, setCartOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState(null);
  const [metodoPago, setMetodoPago] = useState("");
  const [categoriaFiltro, setCategoriaFiltro] = useState("Todos");

  const [detailId, setDetailId] = useState(currentId);
  useEffect(() => {
    const update = () => {
      setDetailId(currentId());
      setCartOpen(false);
    };
    window.addEventListener("popstate", update);
    return () => window.removeEventListener("popstate", update);
  }, []);
  const productoDetalle = catalog.status === "ready" && products.find((p) => p.id === detailId);
  useEffect(() => {
    document.title = (productoDetalle?.name || "B3D Studio") + " | Impresión 3D en Guatemala";
  }, [productoDetalle]);
  const setProductoDetalle = (p) => {
    if (p) history.pushState({ detail: true }, "", productPath(p.id));
    else history.replaceState(null, "", "/");
    setDetailId(p?.id || "");
  };
  const basket = useCart(products, metodoPago);
  const totals = basket.totals;
  const { cartCount } = totals;
  const [qtys, setQtys] = useState({});
  const showToast = (msg, color = "#10b981") => {
    setToast({ msg, color });
    setTimeout(() => setToast(null), 2500);
  };

  const getQty = (id) => qtys[id] || 1;
  const changeProductQty = (id, delta) =>
    setQtys((prev) => ({ ...prev, [id]: Math.max(1, (prev[id] || 1) + delta) }));

  const addToCart = (product, color) => {
    if (options(product.colors).length && !color) {
      setProductoDetalle(product);
      return;
    }
    const qty = getQty(product.id);
    basket.add(product, qty, color);
    showToast(`¡${product.name} x${qty} añadido! 🛒`);
  };
  const categorias = ["Todos", ...Array.from(new Set(products.map((p) => p.category).filter(Boolean)))];
  const filtered = products.filter((p) => {
    const matchSearch =
      p.name?.toLowerCase().includes(search.toLowerCase()) ||
      p.category?.toLowerCase().includes(search.toLowerCase());
    const matchCategoria = categoriaFiltro === "Todos" || p.category === categoriaFiltro;
    return matchSearch && matchCategoria;
  });

  const inputCls = "bg-gray-800 border-gray-700 text-white placeholder-gray-500";

  return (
    <div
      className="min-h-screen bg-gray-950 text-white pb-20"
      style={{ fontFamily: "'Segoe UI', sans-serif" }}
    >
      {/* Toast */}
      {toast && (
        <div
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[70] px-5 py-3 rounded-2xl text-white font-bold shadow-2xl text-sm"
          style={{ background: toast.color, animation: "slideIn 0.3s ease" }}
        >
          {toast.msg}
        </div>
      )}

      <Promotions totals={totals} />

      <StoreHeader
        totals={totals}
        search={search}
        setSearch={setSearch}
        setCartOpen={setCartOpen}
        redes={redes}
        contact={contact}
        categorias={categorias}
        categoriaFiltro={categoriaFiltro}
        setCategoriaFiltro={setCategoriaFiltro}
      />
      {detailId && catalog.status === "ready" && !productoDetalle && (
        <div role="alert" className="text-center p-4">
          El producto ya no está disponible.{" "}
          <a href="/" className="underline">
            Volver al catálogo
          </a>
        </div>
      )}
      <ProductList
        catalog={catalog}
        filtered={filtered}
        search={search}
        setProductoDetalle={setProductoDetalle}
        getQty={getQty}
        changeProductQty={changeProductQty}
        addToCart={addToCart}
        categoriaFiltro={categoriaFiltro}
      />
      <footer className="text-center text-sm text-gray-400 p-4">
        <a href={redes.external ? "https://b3dmaker.vercel.app/admin" : "/admin"}>Administración</a>
      </footer>
      {/* Navegación inferior */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-gray-950 border-t border-gray-800 px-6 py-2">
        <div className="max-w-2xl mx-auto flex items-center justify-around">
          <button
            onClick={() => {
              setSearch("");
              setCategoriaFiltro("Todos");
              window.scrollTo(0, 0);
            }}
            className="flex flex-col items-center gap-0.5 text-violet-400"
          >
            <span className="text-xl">🏠</span>
            <span className="text-xs font-bold">Inicio</span>
          </button>
          <button
            onClick={() => setCategoriaFiltro("Todos")}
            className="flex flex-col items-center gap-0.5 text-gray-500 hover:text-gray-300 transition"
          >
            <span className="text-xl">📦</span>
            <span className="text-xs font-bold">Categorías</span>
          </button>
          <button
            onClick={() => setCartOpen(true)}
            className="relative flex flex-col items-center gap-0.5 text-gray-500 hover:text-gray-300 transition"
          >
            <span className="text-xl">🛒</span>
            <span className="text-xs font-bold">Carrito</span>
            {cartCount > 0 && (
              <span className="absolute -top-1 right-2 bg-pink-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-black">
                {cartCount}
              </span>
            )}
          </button>
          <button
            disabled={!contact}
            onClick={() => contact && window.open(contact, "_blank")}
            className="flex flex-col items-center gap-0.5 text-gray-500 hover:text-gray-300 transition"
          >
            <span className="text-xl">💬</span>
            <span className="text-xs font-bold">Contacto</span>
          </button>
        </div>
      </nav>

      {productoDetalle && (
        <ProductDetail
          key={detailId}
          productoDetalle={productoDetalle}
          setProductoDetalle={setProductoDetalle}
          products={products}
          setCartOpen={setCartOpen}
          cartCount={cartCount}
          changeProductQty={changeProductQty}
          getQty={getQty}
          addToCart={addToCart}
        />
      )}
      <Cart
        cartOpen={cartOpen}
        setCartOpen={setCartOpen}
        basket={basket}
        catalog={catalog}
        social={social}
        contact={contact}
        showToast={showToast}
        metodoPago={metodoPago}
        setMetodoPago={setMetodoPago}
        inputCls={inputCls}
      />
      <style>{`
        @keyframes slideIn { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes popIn { from { opacity: 0; transform: scale(0.5); } to { opacity: 1; transform: scale(1); } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes truckAnim { 0% { transform: translateX(-200px); opacity: 0; } 30% { transform: translateX(0); opacity: 1; } 70% { transform: translateX(0); opacity: 1; } 100% { transform: translateX(200px); opacity: 0; } }
        @keyframes bounce { from { transform: translateY(0) scale(1); } to { transform: translateY(-15px) scale(1.1); } }
        @keyframes confetiFall { 0% { transform: translateY(0) rotate(0deg); opacity: 1; } 100% { transform: translateY(100vh) rotate(720deg); opacity: 0; } }
        .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      `}</style>
    </div>
  );
}
