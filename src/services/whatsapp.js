export function whatsappUrl(value, message) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return "";
    const phone =
      url.hostname === "wa.me"
        ? url.pathname.slice(1).replace(/\/$/, "")
        : ["api.whatsapp.com", "web.whatsapp.com", "www.whatsapp.com", "whatsapp.com"].includes(
              url.hostname,
            )
          ? url.searchParams.get("phone")
          : "";
    const number = phone?.replace(/^\+/, "");
    if (!/^[1-9]\d{6,14}$/.test(number || "")) return "";
    const destination = new URL("https://wa.me/" + number);
    const text = message ?? url.searchParams.get("text");
    if (text) destination.searchParams.set("text", text);
    return destination.href;
  } catch {
    return "";
  }
}

export function orderUrl(contact, cart, totals, customer, reference = "") {
  const { clienteNombre, clienteCelular, clienteDireccion, clienteNota, metodoPago } = customer;
  const {
    descuento15,
    descuento25,
    cartTotal,
    descuentoMonto,
    envioGratis,
    envio,
    contraEntregaExtra,
    totalFinal,
  } = totals;
  const lista = cart
    .map(
      (i) =>
        `  • ${i.qty}x ${i.name}${i.color ? " · " + i.color : ""} (Q${(i.price * i.qty).toFixed(2)})`,
    )
    .join("\n");
  const descLabel = descuento25 ? "🎊 Descuento 25%" : descuento15 ? "🎉 Descuento 15%" : "";
  const savings = [
    (totals.volumeAmount ?? descuentoMonto) > 0 &&
      descLabel &&
      descLabel + ": -Q" + (totals.volumeAmount ?? descuentoMonto).toFixed(2),
    totals.couponCode &&
      "Cupón " +
        totals.couponCode +
        (totals.shippingSaving ? " · envío gratis" : ": -Q" + totals.couponAmount.toFixed(2)),
  ]
    .filter(Boolean)
    .map((line) => "\n  " + line)
    .join("");
  const desglose = `\n💰 *Desglose:*\n  Subtotal: Q${cartTotal.toFixed(2)}${savings}\n  🚚 Envío: ${envioGratis ? "Gratis" : "Q" + envio.toFixed(2)}${contraEntregaExtra > 0 ? "\n  Cargo contra entrega: +Q" + contraEntregaExtra.toFixed(2) : ""}`;
  const mensaje = `📦 *NUEVO PEDIDO - B3D Maker*\n${reference}\n\n👤 *Cliente:* ${clienteNombre}\n📱 *Celular:* ${clienteCelular}\n📍 *Dirección:* ${clienteDireccion}${clienteNota ? `\n📝 *Nota:* ${clienteNota}` : ""}\n\n🛒 *Productos:*\n${lista}${desglose}\n\n💵 *Total: Q${totalFinal.toFixed(2)}*\n💳 *Pago:* ${metodoPago}`;
  return whatsappUrl(contact, mensaje);
}
