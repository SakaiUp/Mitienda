import { useState, useEffect } from "react";
import { ChevronUp, ChevronDown, Trash2, Plus, Save } from "lucide-react";
import { useStore } from "../hooks/useStore";
import { api } from "../services/api";
import { compress } from "../services/photo";
import { initialHome, titles, videoSource } from "../utils/home";
import { categoryOf } from "../utils/deals";
import { Feedback } from "./Reviews";
import { Art } from "./Home";
import FeedStatus from "./FeedStatus";

function Moderation({ notify, onError }) {
  const [rows, set] = useState(null);
  const [busy, lock] = useState(false);
  const [version, refresh] = useState(0);
  useEffect(() => {
    let live = true;
    api("moderate")
      .then((r) => {
        if (live) set(r.reviews);
      })
      .catch((e) => {
        if (live) {
          set([]);
          onError(e);
        }
      });
    return () => {
      live = false;
    };
  }, [version, onError]);
  async function change(e, r) {
    e.preventDefault();
    const reply = new FormData(e.currentTarget).get("reply");
    const status = e.nativeEvent.submitter?.value;
    if (!status) return;
    lock(true);
    try {
      const result = await api("moderate", { id: r.id, status, reply });
      set(result.reviews);
      notify(status === "published" ? "Reseña publicada" : "Reseña oculta");
    } catch (err) {
      onError(err);
    } finally {
      lock(false);
    }
  }
  const labels = { pending: "Pendiente", published: "Publicada", hidden: "Oculta" };
  return (
    <fieldset disabled={busy} className="space-y-4">
      <div className="row">
        <h2 className="text-xl font-bold">Reseñas de pedidos entregados</h2>
        <button className="btn" onClick={() => refresh(version + 1)}>
          Actualizar
        </button>
      </div>
      <p className="text-slate-300">
        Revisa el texto y la foto antes de publicar. Oculta cualquier reseña que muestre datos
        personales.
      </p>
      {!rows
        ? "Cargando…"
        : !rows.length
          ? "Aún no hay reseñas."
          : rows.map((r) => (
              <form className="panel space-y-3" key={r.id} onSubmit={(e) => change(e, r)}>
                <strong className="text-violet-300">{labels[r.status]}</strong>
                <Feedback review={{ ...r, reply: "" }} />
                <label className="block">
                  Respuesta de B3D Maker
                  <textarea className="field" name="reply" defaultValue={r.reply} maxLength={500} />
                </label>
                <div className="flex gap-4">
                  <button className="btn" value="published">
                    {r.status === "published" ? "Guardar respuesta" : "Aprobar y publicar"}
                  </button>
                  <button value="hidden">Ocultar</button>
                </div>
              </form>
            ))}
    </fieldset>
  );
}

function Editor({ initial, products, notify, onError }) {
  const [draft, set] = useState(initial);
  const [busy, lock] = useState("");
  const [dirty, mark] = useState(false);
  const [open, select] = useState("");
  const categories = [...new Set(products.map(categoryOf))];
  function update(list, items) {
    mark(true);
    set((d) => ({ ...d, [list]: items }));
  }
  function patch(list, index, data) {
    update(
      list,
      draft[list].map((item, i) => (i === index ? { ...item, ...data } : item)),
    );
  }
  function controls(list, i, label) {
    const items = draft[list];
    function move(delta) {
      const copy = [...items];
      copy.splice(i + delta, 0, ...copy.splice(i, 1));
      update(list, copy);
      select("");
    }
    return (
      <div className="flex items-center gap-3 ml-auto">
        <button aria-label={"Subir " + label} disabled={i === 0} onClick={() => move(-1)}>
          <ChevronUp />
        </button>
        <button aria-label={"Bajar " + label} disabled={i === items.length - 1} onClick={() => move(1)}>
          <ChevronDown />
        </button>
        {list !== "sections" && (
          <button
            aria-label={"Quitar " + label}
            onClick={() => {
              if (confirm("¿Quitar de la portada? Se aplicará al guardar.")) {
                update(
                  list,
                  items.filter((_, n) => n !== i),
                );
                select("");
              }
            }}
          >
            <Trash2 size={19} />
          </button>
        )}
      </div>
    );
  }
  function field(list, i, key, label, maxLength = 1200) {
    return (
      <label className="block text-sm">
        {label}
        <input
          className="field mt-1"
          maxLength={maxLength}
          value={draft[list][i][key]}
          onChange={(e) => patch(list, i, { [key]: e.target.value })}
        />
      </label>
    );
  }
  function upload(list, i, key, label) {
    const video = key === "url";
    async function send(e) {
      const file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      lock(video ? "Subiendo video…" : "Subiendo foto…");
      try {
        if (video) {
          if (file.size > 60 * 1024 * 1024 || !["video/mp4", "video/webm"].includes(file.type))
            throw Error("Usa un MP4 o WebM de hasta 60 MB.");
          const { presignedUrl, url } = await api("videoUpload", { type: file.type });
          const res = await fetch(presignedUrl, {
            method: "PUT",
            headers: {
              "Content-Type": file.type,
              "x-vercel-blob-access": "private",
              "x-content-type": file.type,
              "x-api-version": "13",
            },
            body: file,
          });
          if (!res.ok) throw Error("No se pudo subir el video. También puedes usar un enlace.");
          patch(list, i, { url });
        } else {
          const { url } = await api("upload", { photo: await compress(file, 1000) });
          patch(list, i, { [key]: url });
        }
      } catch (e) {
        onError(e);
      } finally {
        lock("");
      }
    }
    return (
      <label className="btn inline-block cursor-pointer">
        {label}
        <input
          className="sr-only"
          type="file"
          accept={video ? "video/mp4,video/webm" : "image/*"}
          onChange={send}
        />
      </label>
    );
  }
  async function save() {
    lock("Guardando…");
    try {
      await api("home", draft);
      notify("Portada guardada");
      mark(false);
      window.dispatchEvent(new Event("catalog-change"));
    } catch (e) {
      onError(e);
    } finally {
      lock("");
    }
  }
  return (
    <fieldset className="space-y-5 min-w-0" disabled={!!busy}>
      <h2 className="text-xl font-bold">Orden de la portada</h2>
      <p className="text-slate-300">
        Marca las secciones visibles y usa las flechas para ordenarlas. La barra de promociones y los
        banners permanecen arriba.
      </p>
      <div className="panel space-y-4">
        {draft.sections.map((s, i) => (
          <div key={s.key} className="row">
            <label>
              <input
                className="mr-2"
                type="checkbox"
                checked={s.active}
                onChange={(e) => patch("sections", i, { active: e.target.checked })}
              />
              {titles[s.key]}
            </label>
            {controls("sections", i, titles[s.key])}
          </div>
        ))}
      </div>
      <p className="text-sm text-slate-300">
        En Productos → Editar, marca «Destacar al inicio» para elegir tus destacados. Sin selección se
        muestran hasta ocho artículos disponibles.
      </p>
      <h2 className="text-xl font-bold">Colecciones</h2>
      {draft.collections.map((g, i) => {
        const id = "c" + i;
        return (
          <section className="panel space-y-4" key={id}>
            <div className="flex gap-3 items-center flex-wrap">
              <button
                className="flex gap-3 items-center text-left"
                onClick={() => select(open === id ? "" : id)}
                aria-expanded={open === id}
              >
                <span className="art-preview">
                  <Art key={g.image} group={g} />
                </span>
                <span>
                  {g.name || "Nueva colección"}
                  <small className="text-violet-300 block">
                    {g.active ? "Visible" : "Oculta"} · Editar
                  </small>
                </span>
              </button>
              {controls("collections", i, g.name)}
            </div>
            {open === id && (
              <>
                {field("collections", i, "name", "Nombre de la colección", 36)}
                {field("collections", i, "categories", "Categorías separadas por comas", 500)}
                <small className="block text-slate-300">
                  Categorías actuales: {categories.join(", ")}
                </small>
                <details>
                  <summary>Incluir productos individuales ({g.ids.length})</summary>
                  <div className="max-h-56 overflow-y-auto space-y-2 p-2">
                    {products.map((p) => (
                      <label key={p.id} className="block">
                        <input
                          type="checkbox"
                          className="mr-2"
                          checked={g.ids.includes(p.id)}
                          onChange={(e) =>
                            patch("collections", i, {
                              ids: e.target.checked ? [...g.ids, p.id] : g.ids.filter((x) => x !== p.id),
                            })
                          }
                        />
                        {p.name}
                      </label>
                    ))}
                  </div>
                </details>
                <label className="block">
                  <input
                    type="checkbox"
                    checked={!!g.others}
                    onChange={(e) => patch("collections", i, { others: e.target.checked })}
                  />{" "}
                  Incluir también productos sin otra colección
                </label>
                {field(
                  "collections",
                  i,
                  "image",
                  "Imagen o enlace HTTPS (vacío para usar la ilustración)",
                )}
                {upload("collections", i, "image", "Subir imagen")}
                <label className="block">
                  <input
                    type="checkbox"
                    checked={g.active}
                    onChange={(e) => patch("collections", i, { active: e.target.checked })}
                  />{" "}
                  Visible
                </label>
              </>
            )}
          </section>
        );
      })}
      <button
        className="btn inline-flex gap-1"
        disabled={draft.collections.length >= 16}
        onClick={() => {
          select("c" + draft.collections.length);
          update("collections", [
            ...draft.collections,
            { name: "", categories: "", art: 3, ids: [], active: true, image: "" },
          ]);
        }}
      >
        <Plus />
        Añadir colección
      </button>
      <h2 className="text-xl font-bold">Videos · Así lo hacemos</h2>
      <p className="text-slate-300 text-sm">
        Sube un MP4 o WebM de hasta 60 MB, pega un enlace directo a uno de estos formatos o usa YouTube y
        Shorts. La portada se muestra antes de reproducir.
      </p>
      {draft.videos.map((v, i) => {
        const id = "v" + i;
        return (
          <section className="panel space-y-4" key={id}>
            <div className="flex flex-wrap items-center gap-3">
              <button
                className="text-left"
                onClick={() => select(open === id ? "" : id)}
                aria-expanded={open === id}
              >
                {v.title || "Nuevo video"}
                <small className="block text-violet-300">Editar</small>
              </button>
              {controls("videos", i, v.title)}
            </div>
            {open === id && (
              <>
                {field("videos", i, "title", "Título del video", 70)}
                {field("videos", i, "url", "Enlace del video", 1500)}
                {v.url && !videoSource(v.url) && <p className="text-amber-300">Enlace no compatible.</p>}
                {upload("videos", i, "url", "Subir video")}
                {field("videos", i, "poster", "Imagen de portada opcional")}
                {v.poster && (
                  <img
                    src={v.poster}
                    className="size-24 object-cover rounded-xl"
                    alt="Portada del video"
                  />
                )}
                {upload("videos", i, "poster", "Subir portada")}
                <label className="block">
                  Producto relacionado
                  <select
                    className="field"
                    value={v.productId}
                    onChange={(e) => patch("videos", i, { productId: e.target.value })}
                  >
                    <option value="">Sin enlace</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
          </section>
        );
      })}
      <button
        className="btn inline-flex gap-1"
        disabled={draft.videos.length >= 24}
        onClick={() => {
          select("v" + draft.videos.length);
          update("videos", [...draft.videos, { title: "", url: "", poster: "", productId: "" }]);
        }}
      >
        <Plus />
        Añadir video
      </button>
      <div className="sticky bottom-0 bg-slate-950 py-3 flex flex-wrap gap-3 items-center">
        <button className="btn inline-flex gap-2" disabled={!dirty} onClick={save}>
          <Save size={18} />
          Guardar portada
        </button>
        <span>{busy || (dirty ? "Cambios sin guardar" : "")}</span>
      </div>
    </fieldset>
  );
}
function Settings(props) {
  const { catalog, social } = useStore();
  if (catalog.status !== "ready") return <FeedStatus feed={catalog} label="los productos" />;
  if (social.status !== "ready") return <FeedStatus feed={social} label="la portada" />;
  return <Editor initial={social.data.home ?? initialHome} products={catalog.data} {...props} />;
}
export default function HomeAdmin({ tab, ...props }) {
  return tab === "Reseñas" ? <Moderation {...props} /> : <Settings {...props} />;
}
