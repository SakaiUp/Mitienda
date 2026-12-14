import { BlobPreconditionFailedError } from "@vercel/blob";
import { env } from "node:process";
import { randomUUID, createHash } from "node:crypto";
import { Buffer } from "node:buffer";
import { check, createOrder, currentItems, validateOrder } from "../server/orders.js";
import { read, write, page, image, saveImage } from "../server/storage.js";
import { cookie, login, loggedIn } from "../server/auth.js";
import { options, stages } from "../src/utils/shop.js";
import { whatsappUrl } from "../src/services/whatsapp.js";

const catalog = () => read("catalog.json");
const orderKey = (id) => {
  check(typeof id === "string" && /^\d{13}-[a-f0-9-]{36}$/.test(id), "Referencia incorrecta.");
  return "orders/" + id + ".json";
};

async function saveCatalog(op, body) {
  const current = await catalog();
  const data = current?.data || { products: [] };
  if (op === "social") {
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
      product = {
        ...body,
        id,
        colors,
        removed: false,
        price: Number(body.price),
        stock: Number(body.stock) || 0,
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
      return res.status(503).json({ error: "Abre la tienda oficial de B3D Studio." });
    }
    if (op === "catalog") return res.json((await catalog())?.data || { products: [] });
    if (op === "photo") {
      check(/^[a-f0-9-]{36}$/.test(id));
      const file = await image(id);
      check(file, "Foto no encontrada.", 404);
      res.setHeader("Content-Type", "image/jpeg");
      res.setHeader("Cache-Control", "public,max-age=31536000,immutable");
      return res.end(Buffer.from(await new Response(file.stream).arrayBuffer()));
    }
    if (op === "track" && post) {
      const order = (await read(orderKey(body.id)))?.data;
      check(order, "No encontramos el pedido.", 404);
      return res.json({ status: order.status, history: order.history, guide: order.guide });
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
        await write(key, { ...createOrder(body, current), fingerprint });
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
    if (["product", "remove", "social"].includes(op)) {
      check(JSON.stringify(body).length < 35000, "Reduce el tamaño de los datos.");
      return res.json(await saveCatalog(op, body));
    }
    return res.status(404).json({ error: "Operación desconocida." });
  } catch (error) {
    if (error instanceof BlobPreconditionFailedError) {
      return res.status(409).json({
        error: "Hubo otro cambio durante el guardado. Actualiza la página y revisa los datos antes de guardar.",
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
