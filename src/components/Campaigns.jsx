import { useEffect, useState } from "react";
import { ChevronUp, ChevronDown, ImagePlus, Trash2, Plus, Ticket, Save } from "lucide-react";
import { api } from "../services/api";
import { activeNow, defaults, promoTypes, categoryOf } from "../utils/deals";
import { compress } from "../services/photo";
import { useStore } from "../hooks/useStore";
import FeedStatus from "./FeedStatus";

function Field({ form, set, name, label, type = "text", ...props }) {
  return (
    <label className="block text-sm text-gray-300">
      {label}
      <input
        className="field mt-1"
        type={type}
        {...props}
        value={form[name] ?? ""}
        onChange={(e) => set({ ...form, [name]: e.target.value })}
      />
    </label>
  );
}
function Toggle({ form, set, name, label }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={!!form[name]}
        onChange={(e) => set({ ...form, [name]: e.target.checked })}
      />
      {label}
    </label>
  );
}
function Conditions({ form, set, products, banner }) {
  const name = banner ? "target" : "scope";
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Field form={form} set={set} type="date" name="start" label="Desde" />
        <Field form={form} set={set} type="date" name="end" label="Hasta" />
      </div>
      <p className="text-xs text-gray-400">
        Fechas opcionales, hora de Guatemala. Incluye el día final.
      </p>
      <label className="block text-sm">
        {banner ? "Destino del botón" : "Aplicar a"}
        <select
          className="field mt-1"
          value={form[name] || ""}
          onChange={(e) => set({ ...form, [name]: e.target.value })}
        >
          <option value="">Todo el catálogo</option>
          {banner && <option value="eligible">Productos de hasta Q35</option>}
          <optgroup label="Categorías">
            {[...new Set(products.map(categoryOf))].map((cat) => (
              <option value={"category:" + cat} key={cat}>
                {cat}
              </option>
            ))}
          </optgroup>
          <optgroup label="Productos">
            {products.map((p) => (
              <option key={p.id} value={"product:" + p.id}>
                {p.name}
              </option>
            ))}
          </optgroup>
        </select>
      </label>
      <Toggle form={form} set={set} name="active" label="Activo" />
    </>
  );
}
const empty = {
  code: "",
  type: "percent",
  value: "",
  min: "",
  limit: "",
  cap: "",
  stack: false,
  active: false,
};
function Coupons({ products, onError, notify }) {
  const [coupons, list] = useState(null);
  const [form, set] = useState(null);
  const [busy, lock] = useState(false);
  useEffect(() => {
    api("coupons")
      .then((r) => list(r.coupons))
      .catch(onError);
  }, [onError]);
  async function save(event) {
    event.preventDefault();
    lock(true);
    try {
      const r = await api("coupons", form);
      list(r.coupons);
      set(null);
      notify("Cupón guardado");
    } catch (e) {
      onError(e);
    } finally {
      lock(false);
    }
  }
  return (
    <section className="space-y-4">
      <div className="flex gap-4 items-center justify-between">
        <h2 className="text-xl font-bold">Cupones</h2>
        <button className="btn" onClick={() => set(empty)}>
          + Crear cupón
        </button>
      </div>
      {form && (
        <form onSubmit={save} className="panel space-y-4">
          <Field
            name="code"
            label="Código del cupón"
            form={form}
            set={set}
            disabled={form.edit}
            required
            maxLength={32}
            placeholder="Ej. MAKER10"
          />
          <label className="block text-sm">
            Beneficio
            <select
              value={form.type}
              onChange={(e) => set({ ...form, type: e.target.value })}
              className="field mt-1"
            >
              {Object.entries(promoTypes).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <div className="grid sm:grid-cols-2 gap-3">
            {form.type !== "shipping" && (
              <>
                <Field
                  name="value"
                  label={form.type === "percent" ? "Porcentaje (%)" : "Descuento (Q)"}
                  form={form}
                  set={set}
                  type="number"
                  min="0.01"
                  max={form.type === "percent" ? 100 : undefined}
                  step="0.01"
                  required
                />
                <Field
                  name="cap"
                  label="Ahorro máximo (Q)"
                  form={form}
                  set={set}
                  type="number"
                  step="0.01"
                  min="0"
                />
              </>
            )}
            <Field
              name="min"
              label="Compra mínima (Q)"
              form={form}
              set={set}
              type="number"
              min="0"
              step="0.01"
            />
            <Field name="limit" label="Usos totales" form={form} set={set} type="number" min="0" />
          </div>
          <p className="text-xs text-gray-400">
            Cero o vacío significa sin límite. Cada solicitud registrada consume un uso, aunque luego se
            cancele.
          </p>
          <Conditions form={form} set={set} products={products} />
          {form.type !== "shipping" && (
            <Toggle form={form} set={set} name="stack" label="Acumular con el descuento por cantidad" />
          )}
          <p className="text-xs text-gray-400">
            Sin acumulación se conserva el mayor ahorro. El envío gratuito por cantidad siempre se
            respeta.
          </p>
          <div className="flex gap-3">
            <button className="btn" disabled={busy}>
              Guardar cupón
            </button>
            <button type="button" onClick={() => set(null)}>
              Cancelar
            </button>
          </div>
        </form>
      )}
      {coupons?.length === 0 && (
        <p className="panel">Aún no tienes cupones. Crea uno y actívalo cuando quieras compartirlo.</p>
      )}
      {coupons?.map((c) => (
        <article className="panel flex flex-wrap gap-4 items-center" key={c.code}>
          <Ticket />
          <div className="mr-auto">
            <strong>{c.code}</strong>
            <p className="text-sm text-gray-300">
              {c.type === "percent"
                ? c.value + "%"
                : c.type === "fixed"
                  ? "Q" + c.value
                  : "Envío gratis"}{" "}
              · {c.used} de {c.limit || "∞"} usos
            </p>
          </div>
          <span>
            {!c.active
              ? "Inactivo"
              : c.limit && c.used >= c.limit
                ? "Agotado"
                : activeNow(c)
                  ? "Activo"
                  : "Fuera de fecha"}
          </span>
          <button
            className="btn"
            onClick={() => {
              set({ ...c, edit: true });
              window.scrollTo(0, 0);
            }}
          >
            Editar
          </button>
        </article>
      ))}
    </section>
  );
}
function Banners({ initial, products, notify, onError }) {
  const [items, update] = useState(initial ?? defaults);
  const [busy, lock] = useState(false);
  const [selected, select] = useState(null);
  function change(at, data) {
    update((old) => old.map((b, i) => (i === at ? data : b)));
  }
  function move(from, to) {
    const copy = [...items];
    copy.splice(to, 0, ...copy.splice(from, 1));
    update(copy);
    select(null);
  }
  async function upload(event, i) {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = "";
    lock(true);
    try {
      const photo = await compress(file);
      const result = await api("upload", { photo });
      change(i, { ...items[i], image: result.url });
    } catch (e) {
      onError(e);
    } finally {
      lock(false);
    }
  }
  async function save() {
    lock(true);
    try {
      await api("banners", { banners: items });
      notify("Banners guardados");
      select(null);
      window.dispatchEvent(new Event("catalog-change"));
    } catch (e) {
      onError(e);
    } finally {
      lock(false);
    }
  }
  return (
    <fieldset disabled={busy} className="space-y-4">
      <h2 className="text-xl font-bold">Banners de portada</h2>
      <p className="text-sm text-gray-300">
        Se muestran en este orden cada cinco segundos. Guarda la lista para publicar los cambios.
      </p>
      {items.map((form, i) => {
        const set = (value) => change(i, value);
        return (
          <article key={i} className="panel space-y-3">
            <div className="flex items-center flex-wrap gap-3">
              <button onClick={() => select(i === selected ? null : i)} className="mr-auto text-left">
                <b>
                  {i + 1}. {form.title || "Sin título"}
                </b>
                <span className="text-violet-300 block text-xs">
                  {!form.active ? "Inactivo" : activeNow(form) ? "Visible" : "Fuera de fecha"} · Editar
                </span>
              </button>
              <button disabled={!i} aria-label="Subir posición" onClick={() => move(i, i - 1)}>
                <ChevronUp />
              </button>
              <button
                disabled={i === items.length - 1}
                aria-label="Bajar posición"
                onClick={() => move(i, i + 1)}
              >
                <ChevronDown />
              </button>
              <button
                aria-label="Quitar banner"
                onClick={() => {
                  if (confirm("¿Quitar este banner de la lista?")) {
                    update(items.filter((_, n) => n !== i));
                    select(null);
                  }
                }}
              >
                <Trash2 size={19} />
              </button>
            </div>
            {i === selected && (
              <>
                <Field form={form} set={set} name="title" label="Título" maxLength={60} />
                <Field form={form} set={set} name="subtitle" label="Descripción" maxLength={160} />
                <Field form={form} set={set} name="cta" label="Texto del botón" maxLength={36} />
                <div className="flex items-center gap-4 flex-wrap">
                  {form.image && (
                    <img src={form.image} alt="Imagen del banner" className="h-24 rounded-lg" />
                  )}
                  <label className="btn inline-flex items-center gap-2 cursor-pointer">
                    <ImagePlus size={18} />
                    Subir imagen
                    <input
                      className="sr-only"
                      type="file"
                      accept="image/*"
                      onChange={(e) => upload(e, i)}
                    />
                  </label>
                </div>
                <Field
                  form={form}
                  set={set}
                  name="image"
                  label="Imagen horizontal o enlace HTTPS"
                  placeholder="Proporción recomendada 2:1"
                />
                <Conditions banner form={form} set={set} products={products} />
              </>
            )}
          </article>
        );
      })}
      <div className="flex flex-wrap gap-3">
        <button
          className="btn inline-flex gap-1"
          disabled={items.length >= 12}
          onClick={() => {
            update([
              ...items,
              { title: "", subtitle: "", cta: "Ver productos", target: "", active: false },
            ]);
            select(items.length);
          }}
        >
          <Plus size={18} />
          Añadir banner
        </button>
        <button className="btn inline-flex gap-1" onClick={save}>
          <Save size={18} />
          Guardar banners
        </button>
      </div>
    </fieldset>
  );
}
export default function Campaigns({ tab, ...props }) {
  const { catalog, social } = useStore();
  if (catalog.status !== "ready") return <FeedStatus feed={catalog} label="los productos" />;
  if (tab === "Cupones") return <Coupons products={catalog.data} {...props} />;
  if (social.status !== "ready") return <FeedStatus feed={social} label="los banners" />;
  return <Banners initial={social.data.banners} products={catalog.data} {...props} />;
}
