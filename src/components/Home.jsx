import { useRef, useState } from "react";
import { ArrowRight, Play, X, Clapperboard } from "lucide-react";
import { videoSource } from "../utils/home";
import { soldOut } from "../utils/deals";
import { whatsappUrl } from "../services/whatsapp";
import { ProductCard } from "./ProductList";
import Hero from "./Hero";
import Rail from "./Rail";
import Reviews from "./Reviews";
import FeedStatus from "./FeedStatus";

export function Art({ group }) {
  const [broken, fail] = useState(false);
  return group.image && !broken ? (
    <img className="tile-art" src={group.image} alt="" onError={() => fail(true)} />
  ) : (
    <span aria-hidden="true" className={"tile-art art" + group.art} />
  );
}
function Collections({ groups, open, all }) {
  return (
    <section className="home-block">
      <div className="home-heading">
        <h2>
          <span className="wide-title">Explora nuestras colecciones</span>
          <span className="mini-title">Colecciones</span>
        </h2>
        <button className="all-link" onClick={all}>
          Ver todo <ArrowRight size={18} />
        </button>
      </div>
      <div className="tiles">
        {groups
          .filter((g) => g.active)
          .map((g) => (
            <button key={g.name + g.image} className="tile" onClick={() => open(g)}>
              <Art group={g} />
              <span className="tile-label">
                {g.name}
                <ArrowRight size={21} />
              </span>
            </button>
          ))}
      </div>
    </section>
  );
}
function Clips({ items, products, detail }) {
  const player = useRef(null);
  const [current, pick] = useState(null);
  const [error, fail] = useState(false);
  if (!items.length) return null;
  const linked = (v) => products.find((p) => p.id === v.productId);
  const source = current && videoSource(current.url);
  const close = () => player.current.close();
  return (
    <>
      <Rail title="Así lo hacemos" kind="clips">
        {items.map((v, i) => {
          const cover = v.poster || videoSource(v.url)?.poster || linked(v)?.imageUrl;
          return (
            <button
              key={i}
              aria-label={"Reproducir " + v.title}
              className="clip"
              onClick={() => {
                pick(v);
                fail(false);
                player.current.showModal();
              }}
            >
              {cover ? <img loading="lazy" src={cover} alt="" /> : <Clapperboard size={84} />}
              <span className="play">
                <Play fill="white" size={19} />
              </span>
              <strong>{v.title}</strong>
            </button>
          );
        })}
      </Rail>
      <dialog
        ref={player}
        className="home-modal cinema"
        aria-label="Reproductor"
        onClose={() => pick(null)}
      >
        {current && source && (
          <>
            <div className="row">
              <h3>{current.title}</h3>
              <button aria-label="Cerrar video" onClick={close}>
                <X />
              </button>
            </div>
            {source.embed ? (
              <iframe
                title={current.title}
                src={source.src}
                allow="autoplay; fullscreen; picture-in-picture"
                allowFullScreen
              />
            ) : error ? (
              <p role="alert">No se pudo reproducir el video. Intenta de nuevo más tarde.</p>
            ) : (
              <video src={source.src} autoPlay controls playsInline onError={() => fail(true)} />
            )}
            {linked(current) && (
              <button
                className="gradient"
                onClick={() => {
                  close();
                  detail(linked(current));
                }}
              >
                Ver producto <ArrowRight size={17} />
              </button>
            )}
          </>
        )}
      </dialog>
    </>
  );
}
export function Quote({ contact, topic = "" }) {
  const modal = useRef(null);
  const [idea, write] = useState("");
  const [qty, units] = useState("1");
  const [size, measure] = useState("");
  const [date, when] = useState("");
  const text = [
    "¡Hola, B3D Maker! Quisiera una cotización" + (topic ? " de " + topic : "") + ".",
    idea.trim(),
    "Cantidad: " + qty,
    size.trim() && "Medidas y colores: " + size.trim(),
    date && "Fecha deseada: " + date,
  ]
    .filter(Boolean)
    .join("\n");
  if (!contact) return null;
  return (
    <div className="quote-strip">
      <h2>{topic ? "¿Buscas algo de esta colección?" : "¿Tienes una idea en mente?"}</h2>
      <button className="gradient" onClick={() => modal.current.showModal()}>
        Solicitar cotización <ArrowRight size={19} />
      </button>
      <dialog ref={modal} className="home-modal" aria-label="Solicitar cotización">
        <div className="row">
          <h3>Cuéntanos tu idea</h3>
          <button aria-label="Cerrar cotización" onClick={() => modal.current.close()}>
            <X />
          </button>
        </div>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (idea.trim()) window.open(whatsappUrl(contact, text), "_blank", "noopener,noreferrer");
          }}
        >
          <label className="block">
            ¿Qué te gustaría hacer?
            <textarea
              className="field"
              required
              maxLength={600}
              placeholder="Ej. Llaveros con el nombre de mi promoción"
              value={idea}
              onChange={(e) => write(e.target.value)}
            />
          </label>
          <label className="block">
            Cantidad
            <input
              className="field"
              type="number"
              min="1"
              max="99999"
              required
              value={qty}
              onChange={(e) => units(e.target.value)}
            />
          </label>
          <label className="block">
            Medidas y colores (opcional)
            <input
              className="field"
              maxLength={160}
              value={size}
              onChange={(e) => measure(e.target.value)}
            />
          </label>
          <label className="block">
            Fecha deseada (opcional)
            <input className="field" type="date" value={date} onChange={(e) => when(e.target.value)} />
          </label>
          <p className="text-sm text-gray-300">
            En WhatsApp podrás adjuntar fotos de referencia y revisar el mensaje antes de enviarlo.
          </p>
          <button className="gradient" disabled={!idea.trim()}>
            Cotizar por WhatsApp <ArrowRight size={18} />
          </button>
        </form>
      </dialog>
    </div>
  );
}
export default function Home({ config, redes, show, open, contact, catalog, social, orders, card }) {
  const all = () => show("");
  const available = catalog.data.filter((p) => !soldOut(p));
  const featured = available.filter((p) => p.featured);
  const picks = featured.length ? featured : available.slice(0, 8);
  const enabled = (key) => config.sections.some((s) => s.key === key && s.active);
  const content = {
    collections: <Collections groups={config.collections} open={open} all={all} />,
    featured: picks.length > 0 && (
      <Rail title="Destacados" kind="picks">
        {picks.map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            {...card}
            liked={card.favorites.includes(p.id)}
            qty={card.getQty(p.id)}
          />
        ))}
      </Rail>
    ),
    videos: <Clips items={config.videos} products={catalog.data} detail={card.setProductoDetalle} />,
    reviews: social.status === "ready" && !redes.external && <Reviews orders={orders} />,
    quote: <Quote contact={contact} />,
  };
  return (
    <main className="home">
      {social.status === "ready" && <Hero redes={redes} show={show} />}
      {social.status === "error" && <FeedStatus feed={social} label="la portada" />}
      <FeedStatus feed={catalog} label="el catálogo" />
      {catalog.status === "ready" && (
        <>
          {!catalog.data.length && <p className="empty">No hay productos aún.</p>}
          {(!enabled("collections") || !config.collections.some((g) => g.active)) && (
            <button className="all-link mt-5" onClick={all}>
              Ver todo <ArrowRight size={18} />
            </button>
          )}
          {config.sections
            .filter((s) => s.active)
            .map((s) => content[s.key] && <div key={s.key}>{content[s.key]}</div>)}
        </>
      )}
    </main>
  );
}
