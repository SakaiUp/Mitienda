import { useState, createElement } from "react";
import {
  Heart,
  ShoppingBag,
  Search,
  Package,
  House,
  LayoutGrid,
  X,
  Check,
  ChevronDown,
} from "lucide-react";
export function Brand() {
  return (
    <a className="brand" href="/">
      <img src="/favicon.svg" alt="" />
      B3D Maker
    </a>
  );
}
export default function StoreHeader({
  totals,
  search,
  setSearch,
  setCartOpen,
  groups,
  openGroup,
  categories,
  category,
  choose,
  favorites,
  view,
  go,
  orders,
}) {
  const [menu, open] = useState(false),
    [showSearch, toggle] = useState(false);
  const controls = [
    ["Inicio", House, () => go("home"), view === "home" && category === "Todos"],
    ["Categorías", LayoutGrid, () => open(!menu), category !== "Todos" || menu],
    ["Favoritos", Heart, () => go("favorites"), view === "favorites"],
    ["Carrito", ShoppingBag, () => setCartOpen(true), false],
    ["Pedidos", Package, orders, false],
  ];
  return (
    <>
      <header className="shop-header">
        <div className="boundary topbar">
          <Brand />
          <div className="desktop-links">
            <button className={controls[0][3] ? "here" : ""} onClick={controls[0][2]}>
              Inicio
            </button>
            <button onClick={controls[1][2]} aria-expanded={menu}>
              Categorías <ChevronDown size={16} />
            </button>
            <button onClick={orders}>Mis pedidos</button>
          </div>
          <div className={"searchbox " + (showSearch || search ? "search-open" : "")}>
            <Search size={20} />
            <input
              placeholder="Buscar productos"
              aria-label="Buscar productos"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {(showSearch || search) && (
              <button
                aria-label="Cerrar buscador"
                onClick={() => {
                  setSearch("");
                  toggle(false);
                }}
              >
                <X size={18} />
              </button>
            )}
          </div>
          <button className="onlyphone" onClick={() => toggle(!showSearch)} aria-label="Buscar">
            <Search />
          </button>
          <button
            className="counted"
            aria-label="Ver favoritos"
            onClick={() => go(view === "favorites" ? "home" : "favorites")}
          >
            <Heart fill={view === "favorites" ? "#e83cac" : "none"} />
            {favorites.length > 0 && <i>{favorites.length}</i>}
          </button>
          <button className="counted" aria-label="Abrir carrito" onClick={() => setCartOpen(true)}>
            <ShoppingBag />
            {totals.cartCount > 0 && <i>{totals.cartCount}</i>}
          </button>
        </div>
      </header>
      {menu && (
        <div
          className="sheet-back"
          onClick={() => open(false)}
          onKeyDown={(e) => {
            if (e.key === "Escape") open(false);
          }}
        >
          <section
            className="sheet"
            role="dialog"
            aria-label="Categorías"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="row">
              <h2>Categorías</h2>
              <button autoFocus aria-label="Cerrar categorías" onClick={() => open(false)}>
                <X />
              </button>
            </div>
            {groups.map((g) => (
              <button
                key={g.name}
                className="category-link"
                onClick={() => {
                  openGroup(g);
                  open(false);
                }}
              >
                {g.name}
              </button>
            ))}
            {groups.length > 0 && <p className="pt-4 pb-2 text-sm text-gray-400">Por categoría</p>}
            {categories.map((cat) => (
              <button
                className="category-link"
                key={cat}
                onClick={() => {
                  choose(cat);
                  open(false);
                }}
              >
                {cat === "Todos" ? "Todos los productos" : cat}
                {category === cat && <Check size={18} />}
              </button>
            ))}
          </section>
        </div>
      )}
      <nav className="bottom-nav">
        {controls.map(([label, Icon, click, on]) => (
          <button className={on ? "here" : ""} key={label} onClick={click}>
            {createElement(Icon, { size: 21 })}
            {label}
          </button>
        ))}
      </nav>
    </>
  );
}
