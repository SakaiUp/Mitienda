import { useState } from "react";
import { Heart, ShoppingCart, SlidersHorizontal, ChevronDown, Check } from "lucide-react";
import { options, productPath } from "../utils/shop";
import { categoryOf, soldOut } from "../utils/deals";
import FeedStatus from "./FeedStatus";
import { palette } from "../colors";
function Swatches({ colors }) {
  return (
    <div className="swatches">
      {colors.slice(0, 4).map((c) => (
        <span
          key={c}
          title={c}
          style={{
            background: palette[c.toLowerCase()] || "linear-gradient(125deg,#ae60f5,#75deec,#ff936f)",
          }}
        />
      ))}
      {colors.length > 4 && <small>+{colors.length - 4}</small>}
    </div>
  );
}
export function ProductCard({ product: p, liked, toggle, setProductoDetalle, addToCart, qty }) {
  const [failed, fail] = useState(false);
  const choices = options(p.colors);
  const out = soldOut(p);
  const badge = out ? "Agotado" : p.badge || (p.featured ? "Destacado" : "");
  return (
    <article className="product">
      <button
        className="heart"
        onClick={() => toggle(p.id)}
        aria-label={(liked ? "Quitar de favoritos " : "Guardar en favoritos ") + p.name}
        aria-pressed={liked}
      >
        <Heart fill={liked ? "#ff3e9e" : "none"} />
      </button>
      <a
        href={productPath(p.id)}
        onClick={(e) => {
          if (e.ctrlKey || e.metaKey || e.shiftKey) return;
          e.preventDefault();
          setProductoDetalle(p);
        }}
      >
        <div className="cover">
          {badge && (
            <b className={"tag " + (badge === "Nuevo" || badge === "Oferta" ? "pink" : "")}>{badge}</b>
          )}
          {p.imageUrl && !failed ? (
            <img src={p.imageUrl} alt="" loading="lazy" onError={() => fail(true)} />
          ) : (
            <span className="text-6xl">{p.emoji || "📦"}</span>
          )}
        </div>
        <div className="card-info">
          <h3>{p.name}</h3>
          <p>
            {categoryOf(p)}
            {p.dimensiones ? " · " + p.dimensiones : ""}
          </p>
        </div>
      </a>
      <div className="card-actions">
        <div className="row">
          <strong>Q{Number(p.price).toLocaleString("es-GT", { maximumFractionDigits: 2 })}</strong>
          <Swatches colors={choices} />
        </div>
        <button className="gradient add" disabled={out} onClick={() => addToCart(p)}>
          <ShoppingCart size={18} />
          {out ? (
            "Agotado"
          ) : choices.length ? (
            "Elegir color"
          ) : (
            <span>
              Agregar<span className="large-label"> al carrito</span>
              {qty > 1 ? " ×" + qty : ""}
            </span>
          )}
        </button>
      </div>
    </article>
  );
}
export default function ProductList({
  catalog,
  filtered,
  search,
  category,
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
  emptyCollection,
}) {
  const [panel, setPanel] = useState(false);
  const colors = Array.from(new Set(catalog.data.flatMap((p) => options(p.colors))));
  const set = (name, value) => setFilters({ ...filters, [name]: value });
  const title =
    view === "favorites"
      ? "Favoritos"
      : search
        ? "Resultados"
        : category !== "Todos"
          ? category
          : "Catálogo";
  return (
    <main id="catalogo" className="collection">
      <div className="row collection-heading">
        <h2>{title}</h2>
        <div className="sortbar">
          <button aria-expanded={panel} onClick={() => setPanel(!panel)} aria-label="Filtros">
            <SlidersHorizontal size={17} />
            <span>Filtros</span>
            {filterCount || ""}
          </button>
          <label>
            <span>Ordenar por</span>
            <select value={sort} aria-label="Ordenar por" onChange={(e) => order(e.target.value)}>
              <option value="featured">Destacados</option>
              <option value="new">Más recientes</option>
              <option value="low">Menor precio</option>
              <option value="high">Mayor precio</option>
              <option value="name">Nombre</option>
            </select>
            <ChevronDown size={15} />
          </label>
        </div>
      </div>
      {panel && (
        <div className="filters">
          {["min", "max"].map((field, i) => (
            <label key={field}>
              {i ? "Hasta (Q)" : "Desde (Q)"}
              <input
                type="number"
                min="0"
                className="field"
                value={filters[field]}
                onChange={(e) => set(field, e.target.value)}
              />
            </label>
          ))}
          <label>
            Color
            <select
              value={filters.color}
              className="field"
              onChange={(e) => set("color", e.target.value)}
            >
              <option value="">Todos</option>
              {colors.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          {[
            ["available", "Disponibles"],
            ["sale", "En oferta"],
          ].map(([key, label]) => (
            <button key={key} aria-pressed={filters[key]} onClick={() => set(key, !filters[key])}>
              {filters[key] && <Check size={16} />}
              {label}
            </button>
          ))}
          <button className="underline" onClick={reset}>
            Limpiar
          </button>
        </div>
      )}
      <FeedStatus feed={catalog} label="el catálogo" />
      {catalog.status === "ready" &&
        (!filtered.length ? (
          <div className="empty">
            <p>
              {!catalog.data.length
                ? "No hay productos aún."
                : view === "favorites" && !favorites.length
                  ? "Toca el corazón de un producto para guardarlo aquí."
                  : emptyCollection
                    ? "Todavía no hay productos publicados en esta colección."
                    : "Sin resultados para estos filtros."}
            </p>
            <button className="gradient" onClick={reset}>
              Ver todo
            </button>
          </div>
        ) : (
          <div className="product-grid">
            {filtered.map((p) => (
              <ProductCard
                key={p.id + (p.imageUrl || "")}
                product={p}
                liked={favorites.includes(p.id)}
                {...{ toggle, setProductoDetalle, addToCart }}
                qty={getQty(p.id)}
              />
            ))}
          </div>
        ))}
    </main>
  );
}
