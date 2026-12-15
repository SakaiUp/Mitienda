import { randomUUID, createHash } from "node:crypto";
import { Buffer } from "node:buffer";
import { check } from "./orders.js";
import { read, write, saveImage, image } from "./storage.js";
import { titles, videoSource } from "../src/utils/home.js";
const short = (s, n) => typeof s === "string" && s.length <= n;
const picture = (s) =>
  short(s, 1200) &&
  (!s || /^\/api\/shop\?op=photo&id=[a-f0-9-]{36}$/.test(s) || /^https:\/\/\S+$/i.test(s));

export function validateHome({ sections, collections, videos }) {
  check(
    Array.isArray(sections) &&
      sections.length === Object.keys(titles).length &&
      new Set(sections.map((s) => s?.key)).size === sections.length &&
      sections.every((s) => s && Object.hasOwn(titles, s.key) && typeof s.active === "boolean"),
    "Revisa las secciones de inicio.",
  );
  check(Array.isArray(collections) && collections.length <= 16, "Usa hasta 16 colecciones.");
  check(
    new Set(collections.map((c) => c?.name?.trim?.().toLowerCase())).size === collections.length,
    "Pon un nombre distinto a cada colección.",
  );
  for (const c of collections) {
    check(
      c &&
        short(c.name, 36) &&
        c.name.trim() &&
        short(c.categories, 500) &&
        picture(c.image) &&
        Array.isArray(c.ids) &&
        c.ids.every((id) => short(id, 160)) &&
        Number.isInteger(c.art) &&
        c.art >= 0 &&
        c.art <= 3 &&
        typeof c.active === "boolean",
      "Revisa los datos y la foto de cada colección.",
    );
  }
  check(Array.isArray(videos) && videos.length <= 24, "Usa hasta 24 videos.");
  for (const v of videos)
    check(
      v &&
        short(v.title, 70) &&
        v.title.trim() &&
        short(v.url, 1500) &&
        videoSource(v.url) &&
        picture(v.poster) &&
        short(v.productId, 160),
      "Revisa el título, la portada y el enlace de cada video.",
    );
  return { sections, collections, videos };
}
const key = "reviews.json";
function visible(r) {
  const { id, author, rating, comment, date, reply } = r;
  return {
    id,
    author,
    rating,
    comment,
    date,
    reply,
    photo: r.file ? "/api/shop?op=reviewPhoto&id=" + id : "",
  };
}
export async function submitReview(body, order) {
  check(order?.status === "Entregado", "Solo puedes reseñar un pedido entregado.", 409);
  const { rating, author, comment, photo } = body;
  check(
    short(author, 40) &&
      author.trim() &&
      short(comment, 600) &&
      comment.trim() &&
      Number.isInteger(rating) &&
      rating >= 1 &&
      rating <= 5,
    "Escribe tu nombre, tu comentario y una calificación del 1 al 5.",
  );
  const record = await read(key);
  const reviews = record?.data || [];
  const purchase = createHash("sha256").update(order.id).digest("hex");
  check(!reviews.some((r) => r.purchase === purchase), "Ya recibimos la reseña de este pedido.", 409);
  const entry = {
    id: randomUUID(),
    purchase,
    author: author.trim(),
    rating,
    comment: comment.trim(),
    date: new Date().toISOString(),
    status: "pending",
    reply: "",
  };
  if (photo) {
    check(short(photo, 1200000), "La foto es demasiado grande.");
    const bytes = Buffer.from(photo, "base64");
    check(
      bytes[0] === 255 &&
        bytes[1] === 216 &&
        bytes[2] === 255 &&
        bytes.at(-2) === 255 &&
        bytes.at(-1) === 217,
      "Elige una foto válida.",
    );
    entry.file = randomUUID();
    await saveImage(entry.file, bytes);
  }
  await write(key, [entry, ...reviews], record?.etag);
  return { ok: true };
}
export async function getReviews(admin = false, change) {
  const record = await read(key);
  const rows = record?.data || [];
  if (admin && change) {
    const r = rows.find((r) => r.id === change.id);
    check(
      r && ["published", "hidden"].includes(change.status) && short(change.reply, 500),
      "Revisa la respuesta y el estado.",
    );
    r.status = change.status;
    r.reply = change.reply.trim();
    await write(key, rows, record.etag);
  }
  return {
    reviews: admin
      ? rows.map((r) => ({ ...visible(r), status: r.status }))
      : rows
          .filter((r) => r.status === "published")
          .slice(0, 30)
          .map(visible),
  };
}
export async function reviewPhoto(id, admin) {
  const r = (await read(key))?.data.find((r) => r.id === id);
  check(r?.file && (admin || r.status === "published"), "Foto no disponible.", 404);
  return image(r.file);
}
