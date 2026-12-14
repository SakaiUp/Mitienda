// Guarda solo la huella de la solicitud para reconocer un reintento tras recargar.
export async function requestId(key, ref) {
  if (ref.current.key === key) return ref.current.id;
  const now = Date.now();
  let id = 9999999999999 - now + "-" + crypto.randomUUID();
  try {
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
    const digest = Array.from(new Uint8Array(hash)).join("-");
    const last = JSON.parse(sessionStorage.getItem("order_attempt") || "null");
    if (last?.digest === digest && now - last.date < 3600000) id = last.id;
    sessionStorage.setItem("order_attempt", JSON.stringify({ digest, date: now, id }));
  } catch {
    /* Si se desactivó el almacenamiento de sesión, reutiliza la referencia en memoria. */
  }
  ref.current = { key, id };
  return id;
}
