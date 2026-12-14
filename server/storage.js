import { get, put, list } from "@vercel/blob";
import { env } from "node:process";
const prefix = env.VERCEL_ENV === "production" ? "live/" : "preview/";
export async function read(key) {
  // El guardado condicional necesita la versión original, sin transformar por compresión.
  const item = await get(prefix + key, {
    access: "private",
    useCache: false,
    headers: { "Accept-Encoding": "identity" },
  });
  if (!item) return null;
  return { data: await new Response(item.stream).json(), etag: item.blob.etag };
}
export function write(key, data, etag) {
  return put(prefix + key, JSON.stringify(data), {
    access: "private",
    contentType: "application/json",
    addRandomSuffix: false,
    ...(etag ? { ifMatch: etag } : { allowOverwrite: false }),
  });
}
export async function page(cursor) {
  const result = await list({ prefix: prefix + "orders/", cursor, limit: 20 });
  const orders = await Promise.all(
    result.blobs.map(async (b) => (await read(b.pathname.slice(prefix.length)))?.data),
  );
  return { orders: orders.filter(Boolean), cursor: result.cursor || null };
}
export function image(id) {
  return get(prefix + "photos/" + id + ".jpg", { access: "private" });
}
export function saveImage(id, bytes) {
  return put(prefix + "photos/" + id + ".jpg", bytes, {
    access: "private",
    contentType: "image/jpeg",
    addRandomSuffix: false,
  });
}
