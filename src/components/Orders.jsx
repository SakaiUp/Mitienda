import { ReviewForm } from "./Reviews";
import { useEffect, useState } from "react";
import { api } from "../services/api";
import { stages, trackingPath } from "../utils/shop";
const date = (value) =>
  new Date(value).toLocaleString("es-GT", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Guatemala",
  });
const amount = (n) => "Q" + n.toFixed(2);

function Timeline({ order }) {
  return (
    <ol className="space-y-3 border-l border-slate-700 pl-5 my-5">
      {order.history.map(({ date: when, status }, i) => (
        <li key={i} className="relative">
          <span className="absolute -left-[26px] top-2 w-2.5 h-2.5 bg-violet-400 rounded-full" />
          <div className="font-bold">{status}</div>
          <small className="text-slate-400">{date(when)}</small>
        </li>
      ))}
    </ol>
  );
}
export function Tracking() {
  const [order, set] = useState(null);
  const [error, fail] = useState("");
  const id = location.hash.slice(1);
  useEffect(() => {
    let active = true;
    const update = () =>
      api("track", { id })
        .then((value) => {
          if (active) {
            set(value);
            fail("");
          }
        })
        .catch(() => {
          if (active) fail("No pudimos consultar el pedido. Revisa tu enlace o vuelve a intentar.");
        });
    update();
    const timer = setInterval(update, 60000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [id]);
  return (
    <main className="min-h-screen bg-slate-950 text-white p-5">
      <div className="max-w-lg mx-auto py-8">
        <a href="/" className="text-violet-300">
          ← B3D Maker
        </a>
        <h1 className="text-3xl font-black my-6">Seguimiento de pedido</h1>
        {error && <p role="alert">{error}</p>}
        {order ? (
          <div className="panel">
            <small>Pedido {id.slice(-8).toUpperCase()}</small>
            <h2 className="font-black text-2xl text-violet-300">{order.status}</h2>
            {order.status === "Pendiente" && (
              <p className="text-sm mt-2">Si aún no lo hiciste, confirma tu pedido por WhatsApp.</p>
            )}
            {order.guide && <p className="mt-3">Guía de envío · {order.guide}</p>}
            <Timeline order={order} />
          </div>
        ) : (
          !error && "Consultando…"
        )}
        {order?.status === "Entregado" && <ReviewForm id={id} />}
        <button className="btn mt-4" onClick={() => location.reload()}>
          Actualizar
        </button>
      </div>
    </main>
  );
}
function Row({ order, changed, onError }) {
  const { customer: c, amounts: a, items, id } = order;
  const [busy, lock] = useState(false);
  async function update(event) {
    event.preventDefault();
    lock(true);
    try {
      changed(await api("status", { id, ...Object.fromEntries(new FormData(event.currentTarget)) }));
    } catch (e) {
      onError(e);
    } finally {
      lock(false);
    }
  }
  return (
    <details className="panel group">
      <summary className="cursor-pointer">
        <span className="text-violet-300 font-bold">{order.status}</span>
        <span className="float-right font-black">{amount(a.totalFinal)}</span>
        <p className="font-bold mt-2">
          {c.clienteNombre} · {id.slice(-8).toUpperCase()}
        </p>
        <small className="text-slate-400">
          {date(order.history[0].date)} · {a.cartCount} uds.
        </small>
      </summary>
      <div className="space-y-2 mt-5 border-t border-slate-700 pt-4 break-words text-sm">
        <p>
          {c.clienteCelular} · {c.clienteDireccion}
        </p>
        {c.clienteNota && <p>Nota · {c.clienteNota}</p>}
        <p>{c.metodoPago}</p>
        <ul className="py-3 font-bold">
          {items.map((item, i) => (
            <li key={i}>
              {item.qty} × {item.name} {item.color && "· " + item.color} ·{" "}
              {amount(item.price * item.qty)}
            </li>
          ))}
        </ul>
        <p>
          Subtotal {amount(a.cartTotal)} · Descuento {amount(a.descuentoMonto)} · Envío {amount(a.envio)}{" "}
          · Recargo {amount(a.contraEntregaExtra)}
        </p>
        {a.couponCode && (
          <p className="text-violet-300">
            Cupón {a.couponCode} · {a.shippingSaving ? "Envío gratis" : amount(a.couponAmount)}
          </p>
        )}
        <form onSubmit={update} className="grid sm:grid-cols-2 gap-3 py-3">
          <label>
            Estado
            <select name="status" className="field mt-1" defaultValue={order.status}>
              {stages.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Guía de envío
            <input
              name="guide"
              maxLength={99}
              className="field mt-1"
              placeholder="Opcional"
              defaultValue={order.guide}
            />
          </label>
          <button disabled={busy} className="btn">
            {busy ? "Guardando…" : "Guardar estado"}
          </button>
          <a
            className="p-3 text-center underline"
            href={trackingPath(id)}
            target="_blank"
            rel="noreferrer"
          >
            Ver seguimiento
          </a>
        </form>
        <Timeline order={order} />
      </div>
    </details>
  );
}

export default function Orders({ onError }) {
  const [items, set] = useState(null);
  const [cursor, page] = useState(null);
  const [filter, select] = useState("");
  const [q, search] = useState("");
  const [busy, lock] = useState(false);
  async function load(more = false) {
    lock(true);
    try {
      const data = await api("orders", undefined, more ? { cursor } : {});
      set((prev) => (more ? [...prev, ...data.orders] : data.orders));
      page(data.cursor);
    } catch (e) {
      onError(e);
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    let active = true;
    api("orders")
      .then((data) => {
        if (active) {
          set(data.orders);
          page(data.cursor);
        }
      })
      .catch((e) => {
        if (active) onError(e);
      });
    return () => {
      active = false;
    };
  }, [onError]);
  const visible = items?.filter(
    (o) =>
      (!filter || filter === o.status) &&
      [o.customer.clienteNombre, o.customer.clienteCelular, o.id]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <div className="space-y-3">
      <div className="flex gap-2 flex-wrap">
        <input
          className="field flex-1 min-w-40"
          placeholder="Nombre, teléfono o referencia"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <select className="field sm:max-w-52" value={filter} onChange={(e) => select(e.target.value)}>
          <option value="">Todos los estados</option>
          {stages.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button disabled={busy} className="btn" onClick={() => load()}>
          Actualizar
        </button>
      </div>
      {!items ? (
        "Cargando pedidos…"
      ) : !visible.length ? (
        <p className="panel text-slate-400">No hay pedidos para mostrar.</p>
      ) : (
        visible.map((o) => (
          <Row
            key={o.id}
            order={o}
            changed={(updated) => set(items.map((row) => (row.id === o.id ? updated : row)))}
            onError={onError}
          />
        ))
      )}
      {cursor && (
        <button disabled={busy} className="btn" onClick={() => load(true)}>
          Ver más pedidos
        </button>
      )}
    </div>
  );
}
