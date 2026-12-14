import { useState } from "react";
import { CONDICIONES, PRECIO_MAX_DESCUENTO } from "../utils/cart";
import { orderUrl } from "../services/whatsapp";
import FeedStatus from "./FeedStatus";
export default function Cart({
  cartOpen,
  setCartOpen,
  basket,
  catalog,
  social,
  contact,
  showToast,
  metodoPago,
  setMetodoPago,
  inputCls,
}) {
  const [clienteNombre, setClienteNombre] = useState("");
  const [clienteDireccion, setClienteDireccion] = useState("");
  const [clienteNota, setClienteNota] = useState("");
  const [clienteCelular, setClienteCelular] = useState("");
  const [acordeonDatos, setAcordeonDatos] = useState(false);
  const [acordeonPago, setAcordeonPago] = useState(false);

  const { cart, missing, changed, acceptPrices, changeQty, removeFromCart } = basket;
  const {
    cartCount,
    cartTotal,
    descuento15,
    descuento25,
    pctDescuento,
    descuentoMonto,
    envioGratis,
    envio,
    contraEntregaExtra,
    totalFinal,
  } = basket.totals;
  const blocked = missing.length > 0 || changed.length > 0;

  return (
    <>
      {/* Carrito */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/60" onClick={() => setCartOpen(false)} />
          <div className="w-full max-w-sm bg-gray-900 h-full overflow-y-auto flex flex-col shadow-2xl border-l border-gray-800">
            <div className="flex items-center justify-between p-4 border-b border-gray-800">
              <h2 className="font-black text-xl">🛒 Carrito</h2>
              <button
                onClick={() => setCartOpen(false)}
                className="w-8 h-8 rounded-xl bg-gray-800 flex items-center justify-center text-lg"
              >
                ✕
              </button>
            </div>
            <div className="shrink-0 p-4 space-y-3">
              <FeedStatus feed={catalog} label="el catálogo" />
              {catalog.status === "ready" && (
                <>
                  {missing.map((item) => (
                    <div role="alert" key={item.id} className="text-amber-300">
                      Producto no disponible ({item.qty} uds.).{" "}
                      <button className="underline" onClick={() => removeFromCart(item.id)}>
                        Retirar del carrito
                      </button>
                    </div>
                  ))}
                  {changed.length > 0 && (
                    <div role="alert" className="space-y-2 text-amber-300">
                      <p>El precio cambió. Revisa el total antes de pedir.</p>
                      {changed.map((i) => (
                        <p key={i.id}>
                          {i.name}: Q{i.previousPrice.toFixed(2)} → Q{i.price.toFixed(2)}
                        </p>
                      ))}
                      <button className="underline" onClick={acceptPrices}>
                        Aceptar precios actualizados
                      </button>
                    </div>
                  )}
                  {!missing.length && cart.length === 0 ? (
                    <div className="text-center py-16">
                      <div className="text-5xl mb-3">🛒</div>
                      <p className="text-gray-500">Tu carrito está vacío</p>
                    </div>
                  ) : (
                    cart.map((item) => {
                      const tieneDescuento =
                        (descuento15 || descuento25) && item.price <= PRECIO_MAX_DESCUENTO;

                      return (
                        <div
                          key={item.id}
                          className="flex items-center gap-3 p-3 rounded-2xl bg-gray-800"
                        >
                          <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-gray-700 flex items-center justify-center">
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <span className="text-3xl">{item.emoji || "🛍️"}</span>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-black text-sm leading-tight mb-0.5">{item.name}</p>
                            <p className="text-pink-400 font-black text-base" translate="no">
                              Q{(item.price * item.qty).toFixed(2)}
                            </p>
                            <p className="text-gray-400 text-xs" translate="no">
                              Q{item.price.toFixed(2)} c/u
                            </p>
                            {tieneDescuento && (
                              <p className="text-xs text-violet-300">
                                −{pctDescuento * 100}% en el resumen
                              </p>
                            )}
                          </div>
                          <div className="flex flex-col items-center gap-1 shrink-0">
                            <button
                              onClick={() => changeQty(item.id, 1)}
                              className="w-8 h-8 rounded-xl bg-gray-700 hover:bg-gray-600 font-black text-sm flex items-center justify-center"
                            >
                              +
                            </button>
                            <span className="font-black text-base" translate="no">
                              {item.qty}
                            </span>
                            <button
                              onClick={() => changeQty(item.id, -1)}
                              className="w-8 h-8 rounded-xl bg-gray-700 hover:bg-gray-600 font-black text-sm flex items-center justify-center"
                            >
                              −
                            </button>
                          </div>
                          <button
                            onClick={() => removeFromCart(item.id)}
                            className="text-red-400 text-lg ml-1 shrink-0"
                          >
                            ✕
                          </button>
                        </div>
                      );
                    })
                  )}
                </>
              )}
            </div>
            {catalog.status === "ready" && cart.length > 0 && (
              <div className="p-4 border-t border-gray-800 space-y-3">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Subtotal:</span>
                    <span className="font-bold" translate="no">
                      Q{cartTotal.toFixed(2)}
                    </span>
                  </div>
                  {descuento15 && !descuento25 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-amber-400 font-bold">🎉 Descuento 15%:</span>
                      <span className="text-amber-400 font-bold" translate="no">
                        -Q{descuentoMonto.toFixed(2)}
                      </span>
                    </div>
                  )}
                  {descuento25 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-violet-400 font-bold">🎊 Descuento 25%:</span>
                      <span className="text-violet-400 font-bold" translate="no">
                        -Q{descuentoMonto.toFixed(2)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className={envioGratis ? "text-emerald-400 font-bold" : "text-gray-400"}>
                      🚚 Envío:
                    </span>
                    <span
                      className={envioGratis ? "text-emerald-400 font-bold" : "font-bold"}
                      translate="no"
                    >
                      {envioGratis ? "¡Gratis!" : "Q" + envio.toFixed(2)}
                    </span>
                  </div>
                  {contraEntregaExtra > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-amber-400 font-bold">Cargo contra entrega:</span>
                      <span className="text-amber-400 font-bold" translate="no">
                        +Q4.00
                      </span>
                    </div>
                  )}
                  {!envioGratis && (
                    <p className="text-xs text-amber-400 font-bold text-center">
                      Agrega {6 - cartCount} más para envío gratis 🚚
                    </p>
                  )}
                  {envioGratis && cartCount < 12 && (
                    <p className="text-xs text-amber-400 font-bold text-center">
                      Agrega {12 - cartCount} más para 15% de descuento 🎉
                    </p>
                  )}
                  {descuento15 && (
                    <p className="text-xs text-violet-400 font-bold text-center">
                      Agrega {20 - cartCount} más para 25% de descuento 🎊
                    </p>
                  )}

                  <p className="text-gray-300 text-xs">{CONDICIONES}</p>
                  {cartCount >= 12 && descuentoMonto === 0 && (
                    <p className="text-amber-300 text-sm">Ningún artículo tiene descuento.</p>
                  )}
                  <div className="flex justify-between items-center pt-2 border-t border-gray-700">
                    <span className="font-black text-lg">Total:</span>
                    <span className="font-black text-2xl text-pink-400" translate="no">
                      Q{totalFinal.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Acordeón datos */}
                <div className="rounded-2xl border border-gray-700 overflow-hidden">
                  <button
                    onClick={() => setAcordeonDatos(!acordeonDatos)}
                    className="w-full flex items-center justify-between px-4 py-3 font-black text-sm bg-gray-800 hover:bg-gray-700 transition"
                  >
                    <span>
                      📦 Datos de envío{" "}
                      {clienteNombre && clienteCelular && clienteDireccion ? (
                        "✅"
                      ) : (
                        <span className="text-red-400">*obligatorio</span>
                      )}
                    </span>
                    <span>{acordeonDatos ? "▲" : "▼"}</span>
                  </button>
                  {acordeonDatos && (
                    <div className="p-3 space-y-2 bg-gray-800/50">
                      <input
                        type="text"
                        placeholder="👤 Tu nombre"
                        value={clienteNombre}
                        onChange={(e) => setClienteNombre(e.target.value)}
                        className={`w-full px-3 py-2 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-violet-500 transition ${inputCls} ${!clienteNombre ? "border-red-500" : "border-gray-700"}`}
                      />
                      <input
                        type="tel"
                        placeholder="📱 Número de celular"
                        value={clienteCelular}
                        onChange={(e) => setClienteCelular(e.target.value)}
                        className={`w-full px-3 py-2 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-violet-500 transition ${inputCls} ${!clienteCelular ? "border-red-500" : "border-gray-700"}`}
                      />
                      <input
                        type="text"
                        placeholder="📍 Dirección de entrega"
                        value={clienteDireccion}
                        onChange={(e) => setClienteDireccion(e.target.value)}
                        className={`w-full px-3 py-2 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-violet-500 transition ${inputCls} ${!clienteDireccion ? "border-red-500" : "border-gray-700"}`}
                      />
                      <textarea
                        placeholder="📝 Nota (opcional)"
                        value={clienteNota}
                        onChange={(e) => setClienteNota(e.target.value)}
                        className={`w-full px-3 py-2 rounded-xl border border-gray-700 text-sm outline-none focus:ring-2 focus:ring-violet-500 transition resize-none h-16 ${inputCls}`}
                      />
                    </div>
                  )}
                </div>

                {/* Acordeón pago */}
                <div className="rounded-2xl border border-gray-700 overflow-hidden">
                  <button
                    onClick={() => setAcordeonPago(!acordeonPago)}
                    className="w-full flex items-center justify-between px-4 py-3 font-black text-sm bg-gray-800 hover:bg-gray-700 transition"
                  >
                    <span>
                      💳{" "}
                      {metodoPago || <span className="text-red-400">Método de pago *obligatorio</span>}{" "}
                      {metodoPago ? "✅" : ""}
                    </span>
                    <span>{acordeonPago ? "▲" : "▼"}</span>
                  </button>
                  {acordeonPago && (
                    <div className="p-3 space-y-1 bg-gray-800/50">
                      {[
                        {
                          id: "Transferencia / App bancaria (BAC, BI, Banrural)",
                          label: "🏦 Transferencia / App bancaria",
                          sub: "BAC, BI, Banrural",
                        },
                        { id: "Depósito en banco", label: "🏧 Depósito en banco", sub: "" },
                        { id: "Zigi", label: "⚡ Zigi", sub: "QR o link" },
                        {
                          id: "Contra entrega",
                          label: "🚚 Contra entrega",
                          sub: !envioGratis ? "+Q4.00" : "Sin recargo",
                        },
                      ].map((op) => (
                        <button
                          key={op.id}
                          onClick={() => {
                            setMetodoPago(op.id);
                            setAcordeonPago(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-sm font-bold transition ${metodoPago === op.id ? "border-violet-500 bg-violet-900/30 text-violet-400" : "border-gray-700 bg-gray-800 text-gray-300 hover:border-gray-600"}`}
                        >
                          <span>{op.label}</span>
                          {op.sub && (
                            <span
                              className={`text-xs font-normal ${op.id === "Contra entrega" && !envioGratis ? "text-amber-400 font-bold" : "text-gray-500"}`}
                            >
                              {op.sub}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <FeedStatus feed={social} label="el contacto de pedidos" />
                {social.status === "ready" && !contact && (
                  <p role="alert">WhatsApp no está disponible en este momento.</p>
                )}
                {blocked && (
                  <p className="text-amber-300">Revisa los cambios en tu carrito para continuar.</p>
                )}
                <button
                  disabled={blocked || !contact}
                  onClick={() => {
                    if (!clienteNombre.trim() || !clienteDireccion.trim() || !clienteCelular.trim()) {
                      setAcordeonDatos(true);
                      return showToast("Completa los datos de envío", "#ef4444");
                    }
                    if (!metodoPago) {
                      setAcordeonPago(true);
                      return showToast("Selecciona un método de pago", "#ef4444");
                    }

                    const url = orderUrl(contact, cart, basket.totals, {
                      clienteNombre,
                      clienteCelular,
                      clienteDireccion,
                      clienteNota,
                      metodoPago,
                    });
                    if (url) window.open(url, "_blank", "noopener,noreferrer");
                  }}
                  className="disabled:opacity-50 w-full py-3 rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 text-white font-black text-lg hover:opacity-90 transition active:scale-95"
                >
                  Pedir por WhatsApp 💬
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
