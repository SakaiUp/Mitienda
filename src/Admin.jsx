import HomeAdmin from "./components/HomeAdmin";
import Campaigns from "./components/Campaigns";
import { useState, useEffect, useCallback } from "react";
import AdminDialogs from "./components/AdminDialogs";
import Orders from "./components/Orders";
import { useStore } from "./hooks/useStore";
import { api } from "./services/api";
import FeedStatus from "./components/FeedStatus";
import { options, productPath } from "./utils/shop";

function Login({ setup, enter, onError }) {
  const [busy, lock] = useState(false);
  async function login(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (setup && data.password !== data.repeat)
      return onError(new Error("Las contraseñas deben coincidir."));
    lock(true);
    try {
      await api("login", { activation: data.activation?.trim(), password: data.password });
      enter();
    } catch (e) {
      onError(e);
    } finally {
      lock(false);
    }
  }
  return (
    <form onSubmit={login} className="panel max-w-sm mx-auto mt-14 space-y-4">
      <h1 className="text-2xl font-black">{setup ? "Activa tu panel" : "Iniciar sesión"}</h1>
      {setup && (
        <>
          <p className="text-sm text-slate-300">
            Busca el valor de B3D_ACTIVACION en las variables de entorno de tu proyecto de Vercel. Solo
            se pide la primera vez.
          </p>
          <label className="block">
            Código de activación
            <input
              type="password"
              autoComplete="off"
              name="activation"
              className="field mt-1"
              required
            />
          </label>
        </>
      )}
      <label className="block">
        {setup ? "Crea tu contraseña" : "Contraseña"}
        <input
          className="field mt-1"
          placeholder="Mínimo 12 caracteres"
          name="password"
          type="password"
          autoComplete={setup ? "new-password" : "current-password"}
          minLength={12}
          maxLength={128}
          required
        />
      </label>
      {setup && (
        <label className="block">
          Repite la contraseña
          <input
            name="repeat"
            type="password"
            autoComplete="new-password"
            className="field mt-1"
            required
          />
        </label>
      )}
      <button className="btn w-full" disabled={busy}>
        {busy ? "Un momento…" : setup ? "Activar panel" : "Entrar"}
      </button>
    </form>
  );
}
const blank = {
  name: "",
  category: "",
  emoji: "🛍️",
  price: "",
  stock: "",
  colors: "",
  description: "",
  descLarga: "",
  dimensiones: "",
  tiempoEntrega: "",
  imageUrl: "",
  foto2: "",
  foto3: "",
  foto4: "",
};
function Products({ onError, notify }) {
  const { catalog, social } = useStore();
  const [form, setForm] = useState(null);
  const [redes, setRedes] = useState(null);
  const [saving, setSaving] = useState(false);
  const [query, search] = useState("");
  async function save(action, data) {
    setSaving(true);
    try {
      await api(action, data);
      setForm(null);
      setRedes(null);
      notify(action === "remove" ? "Producto retirado" : "Cambios guardados");
      window.dispatchEvent(new Event("catalog-change"));
    } catch (e) {
      onError(e);
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="space-y-3">
      <div className="flex gap-2 flex-wrap">
        <input
          className="field flex-1 min-w-44"
          placeholder="Buscar productos"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <button
          disabled={social.status !== "ready"}
          className="btn"
          onClick={() =>
            setRedes({ ...social.data, external: undefined, banners: undefined, home: undefined })
          }
        >
          Redes sociales
        </button>
        <button className="btn" onClick={() => setForm({ ...blank })}>
          + Producto
        </button>
      </div>
      <FeedStatus feed={catalog} label="el catálogo" />
      <FeedStatus feed={social} label="el contacto" />
      {catalog.data
        .filter((p) => p.name?.toLowerCase().includes(query.toLowerCase()))
        .map((p) => (
          <div key={p.id} className="panel flex gap-3 items-center flex-wrap">
            {p.imageUrl ? (
              <img className="rounded-xl object-cover size-14" src={p.imageUrl} alt="" />
            ) : (
              <span className="text-3xl">{p.emoji}</span>
            )}
            <div className="flex-1 min-w-32">
              <a className="font-bold" href={productPath(p.id)} target="_blank" rel="noreferrer">
                {p.name} ↗
              </a>
              <p className="text-sm text-slate-400">
                Q{Number(p.price).toFixed(2)} · {options(p.colors).join(", ") || "Sin variantes"}
              </p>
            </div>
            <button
              className="btn"
              onClick={() => setForm({ ...blank, ...p, colors: options(p.colors).join(", ") })}
            >
              Editar
            </button>
            <button
              className="text-sm text-rose-300"
              disabled={saving}
              onClick={() => {
                if (confirm("¿Retirar " + p.name + " del catálogo?")) save("remove", { id: p.id });
              }}
            >
              Retirar
            </button>
          </div>
        ))}
      <AdminDialogs
        modalOpen={!!form}
        setModalOpen={() => setForm(null)}
        editProduct={form?.id}
        form={form}
        setForm={setForm}
        saving={saving}
        setSaving={setSaving}
        saveProduct={() => save("product", form)}
        redesModal={!!redes}
        setRedesModal={() => setRedes(null)}
        redesForm={redes}
        setRedesForm={setRedes}
        saveRedes={() => save("social", redes)}
        inputCls="bg-gray-800 text-white"
      />
    </div>
  );
}
export default function Admin() {
  const [session, set] = useState(null);
  const [tab, select] = useState("Pedidos");
  const [message, notify] = useState("");
  const onError = useCallback((e) => {
    notify(e.message);
    if (e.status === 401) set((prev) => ({ ...prev, authenticated: false }));
  }, []);
  useEffect(() => {
    api("session").then(set).catch(onError);
  }, [onError]);
  async function logout() {
    try {
      await api("logout", {});
      location.replace("/admin");
    } catch (e) {
      onError(e);
    }
  }
  return (
    <main className="bg-slate-950 min-h-screen text-slate-100 px-4 py-8">
      <div className="mx-auto max-w-4xl">
        <header className="flex flex-wrap items-center gap-4 mb-8">
          <h1 className="text-xl font-black mr-auto">
            B3D Maker <span className="text-violet-300">/ Panel</span>
          </h1>
          <a className="text-sm" href="/">
            Ver tienda ↗
          </a>
          {session?.authenticated && (
            <button onClick={logout} className="text-sm underline">
              Cerrar sesión
            </button>
          )}
        </header>
        {message && (
          <button
            role="alert"
            onClick={() => notify("")}
            className="fixed z-[80] top-5 left-1/2 -translate-x-1/2 bg-violet-900 rounded-xl shadow-xl p-3 text-sm"
          >
            {message} ×
          </button>
        )}
        {session?.authenticated ? (
          <>
            <nav className="flex flex-wrap gap-3 sm:gap-5 text-sm sm:text-base border-b border-slate-700 mb-6">
              {["Pedidos", "Productos", "Cupones", "Banners", "Portada", "Reseñas"].map((t) => (
                <button
                  className={
                    "pb-3 font-bold " + (t === tab ? "text-violet-300 border-b-2" : "text-slate-400")
                  }
                  key={t}
                  onClick={() => {
                    select(t);
                    notify("");
                  }}
                >
                  {t}
                </button>
              ))}
            </nav>
            {tab === "Pedidos" ? (
              <Orders onError={onError} />
            ) : tab === "Productos" ? (
              <Products notify={notify} onError={onError} />
            ) : ["Portada", "Reseñas"].includes(tab) ? (
              <HomeAdmin {...{ tab, notify, onError }} />
            ) : (
              <Campaigns tab={tab} notify={notify} onError={onError} />
            )}
          </>
        ) : session ? (
          <Login
            setup={session.setup}
            enter={() => {
              notify("");
              set({ authenticated: true });
            }}
            onError={onError}
          />
        ) : (
          <button onClick={() => location.reload()}>{message ? "Reintentar" : "Cargando…"}</button>
        )}
      </div>
    </main>
  );
}
