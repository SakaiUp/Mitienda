import { BlobPreconditionFailedError } from "@vercel/blob";
import { env } from "node:process";
import { randomUUID, createHash } from "node:crypto";
import { Buffer } from "node:buffer";
import { manageCoupons, quote, undoUse, validateDates } from "../server/coupons.js";
import {
  check,
  createOrder,
  currentItems,
  validateOrder,
  validateItems,
  resolveLines,
} from "../server/orders.js";
import { read, write, page, image, saveImage } from "../server/storage.js";
import { cookie, login, loggedIn } from "../server/auth.js";
import { options, stages } from "../src/utils/shop.js";
import { whatsappUrl } from "../src/services/whatsapp.js";

import { validateHome, submitReview, getReviews, reviewPhoto } from "../server/home.js";
import { videoUpload, videoLink } from "../server/video.js";
const catalog = () => read("catalog.json");
const orderKey = (id) => {
  check(typeof id === "string" && /^\d{13}-[a-f0-9-]{36}$/.test(id), "Referencia incorrecta.");
  return "orders/" + id + ".json";
};

async function saveCatalog(op, body) {
  const current = await catalog();
  const data = current?.data || { products: [] };
  if (op === "home") data.home = validateHome(body);
  else if (op === "banners") {
    check(Array.isArray(body.banners) && body.banners.length <= 12, "Usa hasta 12 banners.");
    for (const b of body.banners) {
      check(
        b &&
          typeof b === "object" &&
          typeof b.active === "boolean" &&
          typeof b.target === "string" &&
          (!b.target || b.target === "eligible" || /^(category|product):.+/.test(b.target)),
        "Revisa el destino del banner.",
      );
      validateDates(b);
      check(
        typeof b.title === "string" &&
          b.title.trim() &&
          b.title.length <= 60 &&
          typeof b.subtitle === "string" &&
          b.subtitle.length <= 160 &&
          typeof b.cta === "string" &&
          b.cta.length <= 36,
        "Revisa los textos del banner.",
      );
      check(
        !b.image || /^(https:\/\/|\/api\/shop\?|\/urban-bones\.webp$)/.test(b.image),
        "Usa una foto subida o un enlace HTTPS.",
      );
    }
    data.banners = body.banners;
  } else if (op === "social") {
    check(!body.whatsapp || whatsappUrl(body.whatsapp), "Revisa el enlace de WhatsApp.");
    for (const url of [body.facebook, body.tiktok])
      check(!url || /^https:\/\//i.test(url), "Usa enlaces https.");
    data.social = body;
  } else {
    const id = body.id || randomUUID();
    check(typeof id === "string" && !id.includes("/") && id.length <= 160);
    let product = { id, removed: true };
    if (op === "product") {
      const colors = options(body.colors);
      check(
        typeof body.name === "string" &&
          body.name.trim() &&
          Number(body.price) > 0 &&
          /^\d+(\.\d{1,2})?$/.test(String(body.price)),
        "Revisa el nombre y el precio.",
      );
      check(
        colors.length <= 50 && colors.every((c) => c.length <= 60),
        "Usa hasta 50 colores con nombres de hasta 60 caracteres.",
      );
      check(
        Number.isSafeInteger(Number(body.stock || 0)) && Number(body.stock || 0) >= 0,
        "Escribe una cantidad entera de existencias.",
      );
      product = {
        ...body,
        id,
        colors,
        removed: false,
        price: Number(body.price),
        stock: Number(body.stock) || 0,
        createdAt: data.products.find((p) => p.id === id)?.createdAt || (!body.id ? Date.now() : 0),
      };
    }
    data.products = [...data.products.filter((p) => p.id !== id), product];
  }
  await write("catalog.json", data, current?.etag);
  return { ok: true };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  const { op, id, cursor } = req.query;
  const body = req.body ?? {};
  try {
    const post = req.method === "POST";
    check(post || req.method === "GET", "Método no permitido.", 405);
    if (post)
      check(req.headers["content-type"]?.split(";")[0] === "application/json", "Se requiere JSON.", 415);
    if (!env.BLOB_READ_WRITE_TOKEN && !env.BLOB_STORE_ID) {
      if (op === "catalog") return res.json({ external: true });
      return res.status(503).json({ error: "Abre la tienda oficial de B3D Maker." });
    }
    if (op === "catalog") return res.json((await catalog())?.data || { products: [] });
    if (op === "review" && post)
      return res.json(await submitReview(body, (await read(orderKey(body.id)))?.data));
    if (op === "reviews" && !post) return res.json(await getReviews());
    if (op === "video" && !post) {
      const home = (await catalog())?.data.home;
      check(
        home?.sections.some((s) => s.key === "videos" && s.active) &&
          home.videos.some((v) => v.url === "/api/shop?op=video&id=" + id),
        "Video no disponible.",
        404,
      );
      res.setHeader("Location", await videoLink(id));
      return res.status(302).end();
    }
    if (op === "photo" || op === "reviewPhoto") {
      check(/^[a-f0-9-]{36}$/.test(id));
      const file =
        op === "photo" ? await image(id) : await reviewPhoto(id, !!env.B3D_SESSION_KEY && loggedIn(req));
      check(file, "Foto no encontrada.", 404);
      res.setHeader("Content-Type", "image/jpeg");
      if (op === "photo") res.setHeader("Cache-Control", "public,max-age=31536000,immutable");
      return res.end(Buffer.from(await new Response(file.stream).arrayBuffer()));
    }
    if (op === "track" && post) {
      const order = (await read(orderKey(body.id)))?.data;
      check(order, "No encontramos el pedido.", 404);
      return res.json({ status: order.status, history: order.history, guide: order.guide });
    }
    if (op === "quote" && post) {
      validateItems(body.items);
      const current = await currentItems(body.items, (await catalog())?.data || {});
      const result = await quote(body.code, resolveLines(body.items, current), body.payment);
      return res.json(result.amounts);
    }
    if (op === "order" && post) {
      validateOrder(body);
      const key = orderKey(body.id);
      const fingerprint = createHash("sha256").update(JSON.stringify(body)).digest("hex");
      const prev = (await read(key))?.data;
      if (prev)
        check(prev.fingerprint === fingerprint, "Ya existe otra solicitud con esta referencia.", 409);
      else {
        const current = await currentItems(body.items, (await catalog())?.data || {});
        const discount = body.coupon
          ? await quote(
              body.coupon,
              resolveLines(body.items, current),
              body.customer.metodoPago,
              body.id,
            )
          : null;
        const order = createOrder(body, current, discount?.amounts);
        await discount?.reserve();
        try {
          await write(key, { ...order, fingerprint });
        } catch (error) {
          const committed = await read(key);
          if (!committed && discount) await undoUse(order.amounts.couponCode, body.id);
          if (committed?.data?.fingerprint !== fingerprint) throw error;
        }
      }
      return res.json({ id: body.id });
    }
    check(env.B3D_SESSION_KEY, "El panel aún no está configurado.", 503);
    if (op === "session")
      return res.json({ authenticated: loggedIn(req), setup: !(await read("admin.json")) });
    if (op === "login" && post) {
      await login(body);
      cookie(res);
      return res.json({ ok: true });
    }
    if (op === "logout" && post) {
      cookie(res, true);
      return res.json({ ok: true });
    }
    check(loggedIn(req), "Inicia sesión de nuevo.", 401);
    if (op === "moderate") return res.json(await getReviews(true, post ? body : null));
    if (op === "videoUpload" && post) return res.json(await videoUpload(body.type));
    if (op === "coupons") return res.json(await manageCoupons(post ? body : null));
    if (op === "orders") return res.json(await page(cursor));
    check(post, "Método no permitido.", 405);
    if (op === "status") {
      const key = orderKey(body.id);
      const record = await read(key);
      check(record, "Pedido no encontrado.", 404);
      check(stages.includes(body.status) && typeof body.guide === "string" && body.guide.length < 100);
      const order = record.data;
      if (order.status !== body.status)
        order.history.push({ status: body.status, date: new Date().toISOString() });
      order.status = body.status;
      order.guide = body.guide.trim();
      await write(key, order, record.etag);
      return res.json(order);
    }
    if (op === "upload") {
      check(
        typeof body.photo === "string" && body.photo.length < 4000000,
        "La imagen es demasiado grande.",
      );
      const bytes = Buffer.from(body.photo, "base64");
      check(bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255, "Usa una foto válida.");
      const uid = randomUUID();
      await saveImage(uid, bytes);
      return res.json({ url: "/api/shop?op=photo&id=" + uid });
    }
    if (["product", "remove", "social", "banners", "home"].includes(op)) {
      check(JSON.stringify(body).length < 35000, "Reduce el tamaño de los datos.");
      return res.json(await saveCatalog(op, body));
    }
    return res.status(404).json({ error: "Operación desconocida." });
  } catch (error) {
    if (error instanceof BlobPreconditionFailedError) {
      return res.status(409).json({
        error:
          "Hubo otro cambio durante el guardado. Actualiza la página y revisa los datos antes de guardar.",
      });
    }
    if (!error.publicMessage) {
      console.error("Error de la tienda", { operation: op, type: error.constructor?.name });
    }
    return res
      .status(error.publicMessage ? error.status : 503)
      .json({ error: error.publicMessage || "No se pudo completar la operación. Vuelve a intentarlo." });
  }
}
