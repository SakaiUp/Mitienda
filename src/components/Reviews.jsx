import { useEffect, useRef, useState } from "react";
import { BadgeCheck, Star } from "lucide-react";
import { api } from "../services/api";
import { compress } from "../services/photo";
import Rail from "./Rail";

export function ReviewForm({ id }) {
  const [busy, lock] = useState(false);
  const [sent, done] = useState(false);
  const [error, fail] = useState("");
  const [rating, rate] = useState(0);
  async function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (!rating) return fail("Elige de una a cinco estrellas.");
    lock(true);
    fail("");
    try {
      const file = data.get("photo");
      const photo = file?.size ? await compress(file, 840) : "";
      await api("review", {
        id,
        rating,
        author: data.get("author"),
        comment: data.get("comment"),
        photo,
      });
      done(true);
    } catch (e) {
      fail(e.message);
    } finally {
      lock(false);
    }
  }
  return (
    <section className="panel mt-5">
      <h2 className="text-xl font-bold">¿Cómo fue tu experiencia?</h2>
      {sent ? (
        <p role="status" className="mt-3">
          ¡Gracias! Recibimos tu reseña y la revisaremos antes de publicarla.
        </p>
      ) : (
        <form onSubmit={submit}>
          <fieldset disabled={busy} className="space-y-3 mt-3">
            <div className="flex gap-1" role="group" aria-label="Calificación">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  className="p-1 text-amber-300"
                  aria-label={n + " de 5"}
                  aria-pressed={rating === n}
                  onClick={() => rate(n)}
                >
                  <Star fill={rating >= n ? "currentColor" : "none"} />
                </button>
              ))}
            </div>
            <label className="block">
              Nombre público o apodo
              <input name="author" required maxLength={40} className="field" placeholder="Ej. Ana M." />
            </label>
            <label className="block">
              Comentario
              <textarea name="comment" required maxLength={600} className="field" rows={3} />
            </label>
            <label className="block">
              Foto opcional del producto
              <input name="photo" className="field" type="file" accept="image/*" />
            </label>
            <p className="text-sm text-slate-300">
              Tu nombre público, comentario, calificación y foto podrán aparecer en la portada. Evita
              incluir datos personales o la etiqueta de envío.
            </p>
            {error && (
              <p role="alert" className="text-amber-300">
                {error}
              </p>
            )}
            <button className="btn">{busy ? "Enviando…" : "Enviar reseña"}</button>
          </fieldset>
        </form>
      )}
    </section>
  );
}
export function Feedback({ review: r }) {
  return (
    <div className="feedback">
      <div className="review-top">
        <span className="initial">{r.author.slice(0, 1).toUpperCase()}</span>
        <div>
          <strong>{r.author}</strong>
          <div className="stars" aria-label={r.rating + " de 5"}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Star size={15} key={n} fill={n <= r.rating ? "currentColor" : "none"} />
            ))}
          </div>
        </div>
        {r.photo && (
          <a href={r.photo} target="_blank" rel="noreferrer">
            <img loading="lazy" src={r.photo} alt="Foto del cliente" />
          </a>
        )}
      </div>
      <p>{r.comment}</p>
      {r.reply && (
        <div className="response">
          <strong>B3D Maker</strong>
          <p>{r.reply}</p>
        </div>
      )}
      <small>
        <BadgeCheck size={16} />
        Compra verificada ·{" "}
        {new Date(r.date).toLocaleDateString("es-GT", { timeZone: "America/Guatemala" })}
      </small>
    </div>
  );
}
export default function Reviews({ orders }) {
  const root = useRef(null);
  const [items, update] = useState(null);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let live = true;
    const load = () =>
      api("reviews")
        .then((r) => {
          if (live) update(r.reviews);
        })
        .catch(() => {
          if (live) update(false);
        });
    if (!window.IntersectionObserver) {
      if (attempt) load();
      return () => {
        live = false;
      };
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          load();
        }
      },
      { rootMargin: "300px" },
    );
    observer.observe(root.current);
    return () => {
      live = false;
      observer.disconnect();
    };
  }, [attempt]);
  return (
    <div ref={root} className="testimonials">
      <Rail title="Lo que dicen nuestros clientes" short="Reseñas" kind="reviews">
        {items?.length ? items.map((r) => <Feedback key={r.id} review={r} />) : null}
      </Rail>
      <div className="review-note">
        {items === false || (!window.IntersectionObserver && items === null) ? (
          <button className="underline" onClick={() => retry(attempt + 1)}>
            Volver a cargar reseñas
          </button>
        ) : (
          <p>
            {items?.length
              ? "¿Ya recibiste tu pedido?"
              : "Comparte tu experiencia desde el seguimiento de tu pedido entregado."}
          </p>
        )}
        <button onClick={orders}>
          Mis pedidos <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}
