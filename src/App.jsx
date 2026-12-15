import { useState, useEffect } from "react";
import { useCart } from "./hooks/useCart";
import { useStore } from "./hooks/useStore";
import { whatsappUrl } from "./services/whatsapp";
import Progress from "./components/Promotions";
import StoreHeader, { Brand } from "./components/StoreHeader";
import { productPath, options, savedIds, recentOrders, trackingPath } from "./utils/shop";
import ProductList from "./components/ProductList";
import ProductDetail from "./components/ProductDetail";
import Cart from "./components/Cart";
import Home, { Quote } from "./components/Home";
import { initialHome, belongs } from "./utils/home";
import { MessageCircle, X, Package } from "lucide-react";
import { categoryOf, soldOut } from "./utils/deals";

const clean = { min: "", max: "", color: "", available: false, sale: false };
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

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
  const [category, choose] = useState("Todos");
  const config = redes.home ?? initialHome;
  const [collection, pickCollection] = useState("");
  const group = config.collections.find((c) => c.name === collection && c.active);
  const orders = () => display(recentOrders());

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
    document.title = (productoDetalle?.name || "B3D Maker") + " | Impresión 3D en Guatemala";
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

  const [favorites, setFavorites] = useState(() => savedIds("b3d_favorites"));
  const [view, setView] = useState("home");
  const [filters, setFilters] = useState(clean);
  const [sort, order] = useState("featured");
  const [historyIds, display] = useState(null);
  function toggle(id) {
    const next = favorites.includes(id) ? favorites.filter((i) => i !== id) : [id, ...favorites];
    setFavorites(next);
    try {
      localStorage.setItem("b3d_favorites", JSON.stringify(next));
    } catch {
      showToast("Favoritos disponibles solo en esta pestaña");
    }
  }
  const categories = ["Todos", ...new Set(products.map(categoryOf))];
  const filterCount = Object.values(filters).filter(Boolean).length;
  const query = normalize(search.trim());
  const filtered = products.filter(
    (p) =>
      (view !== "favorites" || favorites.includes(p.id)) &&
      (!group || belongs(p, group, config.collections)) &&
      (category === "Todos" || categoryOf(p) === category) &&
      (!query ||
        normalize([p.name, p.category, p.description, ...options(p.colors)].join(" ")).includes(
          query,
        )) &&
      (!filters.min || Number(p.price) >= Number(filters.min)) &&
      (!filters.max || Number(p.price) <= Number(filters.max)) &&
      (!filters.available || !soldOut(p)) &&
      (!filters.sale || p.badge === "Oferta") &&
      (!filters.color || options(p.colors).includes(filters.color)),
  );
  const created = (p) =>
    Number(p.createdAt?.seconds) * 1000 ||
    Number(p.createdAt) ||
    (typeof p.createdAt === "string" && Date.parse(p.createdAt)) ||
    0;
  const sorts = {
    featured: (a, b) => Number(!!b.featured) - Number(!!a.featured),
    new: (a, b) => created(b) - created(a) || Number(b.badge === "Nuevo") - Number(a.badge === "Nuevo"),
    low: (a, b) => a.price - b.price,
    high: (a, b) => b.price - a.price,
    name: (a, b) => a.name.trim().localeCompare(b.name.trim(), "es"),
  };
  filtered.sort(sorts[sort]);
  function go(page = "home") {
    setSearch("");
    choose("Todos");
    pickCollection("");
    setFilters(clean);
    order("featured");
    setView(page);
    document.documentElement.scrollTop = 0;
  }
  const reset = () => go("catalog");
  function openGroup(g) {
    reset();
    pickCollection(g.name);
  }
  const home = view === "home" && !query;
  function show(target = "") {
    if (target.startsWith("product:")) {
      const p = products.find((p) => p.id === target.slice(8));
      if (p) return setProductoDetalle(p);
    }
    reset();
    if (target.startsWith("category:")) choose(target.slice(9));
    if (target === "eligible") setFilters({ ...clean, max: "35" });
    requestAnimationFrame(() =>
      document.getElementById("catalogo")?.scrollIntoView?.({ block: "start" }),
    );
  }
  useEffect(() => {
    if (!cartOpen && !historyIds && !productoDetalle) return;
    const onKey = (e) => {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      if (cartOpen) setCartOpen(false);
      else if (historyIds) display(null);
      else {
        history.replaceState(null, "", "/");
        setDetailId("");
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [cartOpen, historyIds, productoDetalle]);
  const inputCls = "bg-gray-800 border-gray-700 text-white placeholder-gray-500";

  return (
    <div className="store">
      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={`pointer-events-none fixed ${cartOpen ? "top-4" : "catalog-toast"} left-1/2 -translate-x-1/2 z-[70] px-5 py-3 rounded-2xl text-white font-bold shadow-2xl text-sm`}
          style={{ background: toast.color, animation: "slideIn 0.3s ease" }}
        >
          {toast.msg}
        </div>
      )}

      <StoreHeader
        {...{ totals, search, setSearch, setCartOpen, categories, category, favorites, view, go }}
        choose={(cat) => show(cat === "Todos" ? "" : "category:" + cat)}
        orders={orders}
        groups={
          config.sections.some((s) => s.key === "collections" && s.active)
            ? config.collections.filter((c) => c.active)
            : []
        }
        openGroup={openGroup}
      />
      <div className="boundary">
        <Progress totals={totals} />
        {detailId && catalog.status === "ready" && !productoDetalle && (
          <div role="alert" className="text-center p-4">
            El producto ya no está disponible.{" "}
            <a href="/" className="underline">
              Volver al catálogo
            </a>
          </div>
        )}
        {home ? (
          <Home
            {...{ config, redes, show, contact, catalog, social, orders }}
            open={openGroup}
            card={{ favorites, toggle, setProductoDetalle, getQty, addToCart }}
          />
        ) : (
          <>
            <div className="crumbs">
              <button onClick={() => go()}>← Inicio</button>
              {view !== "catalog" || group || category !== "Todos" || query ? (
                <button onClick={reset}>Ver catálogo completo →</button>
              ) : null}
            </div>
            {group &&
              !query &&
              !filterCount &&
              config.sections.some((s) => s.key === "quote" && s.active) && (
                <Quote contact={contact} topic={group.name} />
              )}
            <ProductList
              {...{
                catalog,
                filtered,
                search,
                category: group?.name || category,
                view,
                favorites,
                toggle,
                setProductoDetalle,
                getQty,
                addToCart,
                filters,
                setFilters,
                sort,
                order,
                reset,
                filterCount,
                emptyCollection: group && !query && !filterCount,
              }}
            />
          </>
        )}
        <footer className="foot">
          <Brand />
          <span>Hecho en Guatemala</span>
          {[
            ["Facebook", redes.facebook],
            ["TikTok", redes.tiktok],
            ["WhatsApp", contact],
          ].map(
            ([name, url]) =>
              /^https:\/\//i.test(url) && (
                <a key={name} href={url} target="_blank" rel="noreferrer">
                  {name}
                </a>
              ),
          )}
          <a href={redes.external ? "https://b3dmaker.vercel.app/admin" : "/admin"}>Administración</a>
        </footer>
      </div>
      {contact && (
        <a
          href={contact}
          className="chat"
          target="_blank"
          rel="noreferrer"
          aria-label="Contactar por WhatsApp"
        >
          <MessageCircle size={28} />
        </a>
      )}
      {historyIds && (
        <div className="sheet-back" onClick={() => display(null)}>
          <section
            role="dialog"
            aria-label="Mis pedidos"
            className="sheet"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="row">
              <h2>Mis pedidos</h2>
              <button autoFocus aria-label="Cerrar pedidos" onClick={() => display(null)}>
                <X />
              </button>
            </div>
            <p className="text-gray-400 py-3">
              {historyIds.length
                ? "Pedidos recientes guardados en este navegador"
                : "Todavía no hay pedidos en este navegador. Si ya hiciste uno, usa el enlace de seguimiento de WhatsApp."}
            </p>
            {historyIds.map((id) => (
              <a className="category-link" key={id} href={trackingPath(id)}>
                <Package size={18} />
                Pedido {id.slice(-8).toUpperCase()} · Ver estado
              </a>
            ))}
          </section>
        </div>
      )}
      {productoDetalle && (
        <ProductDetail
          key={detailId}
          productoDetalle={productoDetalle}
          setProductoDetalle={setProductoDetalle}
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
      `}</style>
    </div>
  );
}
