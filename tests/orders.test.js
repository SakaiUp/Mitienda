import { initialHome, belongs, videoSource } from "../src/utils/home";
import { beforeEach, expect, test, vi } from "vitest";
import { env } from "node:process";
import { randomUUID } from "node:crypto";
import { Buffer } from "node:buffer";
import handler from "../api/shop";
import { BlobPreconditionFailedError } from "@vercel/blob";
import { write } from "../server/storage";
import { mergeProducts, options } from "../src/utils/shop";
import { resolveCart, restoreCart, totals } from "../src/utils/cart";
import { orderUrl } from "../src/services/whatsapp";
import { createOrder } from "../server/orders";
const db = new Map();
vi.mock("../server/storage.js", () => ({
  read: async (key) => (db.has(key) ? { data: structuredClone(db.get(key)), etag: "v1" } : null),
  write: vi.fn(async (key, data, etag) => {
    if (!etag && db.has(key)) throw new Error();
    db.set(key, structuredClone(data));
  }),
  page: async () => ({
    orders: [...db.entries()].filter(([k]) => k.startsWith("orders/")).map(([, value]) => value),
  }),
  saveImage: async (id, bytes) => db.set("photos/" + id, bytes),
  image: async (id) => ({ stream: db.get("photos/" + id) }),
}));
const product = { id: "t", name: "Tortuga", price: 20, colors: ["Rojo", "Azul"] };
const items = [
  { id: "t", qty: 6, color: "Azul", price: 20 },
  { id: "t", qty: 6, color: "Rojo", price: 20 },
];
const contact = "https://wa.me/50255550000";
const customer = {
  clienteNombre: "Ejemplo",
  clienteDireccion: "Zona de prueba",
  clienteCelular: "12345678",
  clienteNota: "",
  metodoPago: "Zigi",
};
const body = {
  items,
  customer,
  contact,
  total: 204,
  id: 9999999999999 - Date.now() + "-" + randomUUID(),
};
let cookie = "";
async function call(op, input, admin = false, params = {}) {
  const res = {
    statusCode: 200,
    setHeader(k, v) {
      if (k === "Set-Cookie") cookie = v.split(";")[0];
    },
    status(n) {
      this.statusCode = n;
      return this;
    },
    json(value) {
      this.data = value;
    },
    end(bytes) {
      this.bytes = bytes;
    },
  };
  await handler(
    {
      method: input === undefined ? "GET" : "POST",
      headers: { "content-type": "application/json", cookie: admin ? cookie : "" },
      body: input,
      query: { op, ...params },
    },
    res,
  );
  return res;
}
beforeEach(() => {
  db.clear();
  cookie = "";
  env.B3D_ACTIVACION = randomUUID();
  env.B3D_SESSION_KEY = randomUUID();
  env.BLOB_STORE_ID = "local-test";
  db.set("catalog.json", { products: [product], social: { whatsapp: contact } });
});
test("colores, cambios y bajas no se mezclan", () => {
  expect(options("Azul, azul, Rojo")).toHaveLength(2);
  expect(mergeProducts([product], [{ id: "t", removed: true }])).toEqual([]);
  const lines = restoreCart(JSON.stringify(items));
  const { cart } = resolveCart(lines, [product]);
  expect(cart).toHaveLength(2);
  expect(totals(cart).totalFinal).toBe(204);
  expect(resolveCart(lines, [{ ...product, colors: ["Azul"] }]).missing[0].color).toBe("Rojo");
  const text = new URL(orderUrl(contact, cart, totals(cart), customer)).searchParams.get("text");
  expect(text).toContain("Tortuga · Azul");
  expect(text).toContain("Tortuga · Rojo");
});
test("el pedido debe coincidir con las opciones y el precio vigentes", () => {
  expect(() => createOrder(body, { contact, products: [{ ...product, price: 25 }] })).toThrow();
  expect(() => createOrder(body, { contact, products: [{ ...product, colors: ["Azul"] }] })).toThrow();
});
test("se guarda una vez, el cliente solo ve el avance y el panel conserva el historial", async () => {
  const activation = env.B3D_ACTIVACION,
    password = randomUUID();
  expect((await call("session")).data.setup).toBe(true);
  expect((await call("login", { activation, password })).statusCode).toBe(200);
  expect((await call("session", undefined, true)).data.authenticated).toBe(true);
  expect((await call("order", body)).statusCode).toBe(200);
  expect((await call("order", body)).statusCode).toBe(200);
  expect((await call("orders", undefined, true)).data.orders).toHaveLength(1);
  const id = body.id;
  expect((await call("status", { id, status: "Enviado", guide: "GT-01" }, true)).statusCode).toBe(200);
  const { data } = await call("track", { id });
  expect(Object.keys(data).sort()).toEqual(["guide", "history", "status"]);
  expect(data.guide).toBe("GT-01");
  expect(data.history.map((x) => x.status)).toEqual(["Pendiente", "Enviado"]);
  await call("logout", {}, true);
  expect((await call("session", undefined, true)).data.authenticated).toBe(false);
  expect((await call("login", { password })).statusCode).toBe(200);
});
test("publicar y retirar una variante con imagen", async () => {
  await call("login", { password: randomUUID(), activation: env.B3D_ACTIVACION });
  const bytes = Buffer.from([255, 216, 255, 217]);
  const {
    data: { url },
  } = await call("upload", { photo: bytes.toString("base64") }, true);
  expect((await call("photo", undefined, false, { id: url.split("id=")[1] })).bytes).toEqual(bytes);
  await call("product", { ...product, colors: "Negro, Blanco", imageUrl: url }, true);
  expect((await call("catalog")).data.products[0].colors).toEqual(["Negro", "Blanco"]);
  await call("remove", { id: product.id }, true);
  expect((await call("catalog")).data.products[0].removed).toBe(true);
});

test("agregar, editar y retirar conserva los otros productos y la configuración", async () => {
  await call("login", { password: randomUUID(), activation: env.B3D_ACTIVACION });
  const catalog = async () => (await call("catalog")).data;
  const extra = { name: "Llavero", price: "25", colors: "Rojo, Azul" };
  expect((await call("product", extra, true)).statusCode).toBe(200);
  const first = await catalog();
  expect(first.products).toHaveLength(2);
  const saved = first.products.find((p) => p.name === extra.name);
  expect(saved).toMatchObject({ price: 25, colors: ["Rojo", "Azul"] });
  expect((await call("product", { ...saved, price: "23.50" }, true)).statusCode).toBe(200);
  const edited = await catalog();
  expect(edited.products).toHaveLength(2);
  expect(edited.products.find((p) => p.id === saved.id).price).toBe(23.5);
  expect((await call("remove", { id: saved.id }, true)).statusCode).toBe(200);
  const end = await catalog();
  expect(mergeProducts([product, saved], end.products)).toEqual([product]);
  expect(end.social).toEqual({ whatsapp: contact });
});

test("avisa si el catálogo cambió durante el guardado sin forzar una segunda escritura", async () => {
  await call("login", { password: randomUUID(), activation: env.B3D_ACTIVACION });
  write.mockClear();
  write.mockRejectedValueOnce(new BlobPreconditionFailedError());
  const response = await call("remove", { id: product.id }, true);
  expect(response.statusCode).toBe(409);
  expect(response.data.error).toContain("otro cambio");
  expect(write).toHaveBeenCalledTimes(1);
  expect(db.get("catalog.json").products).toEqual([product]);
});

async function promo(overrides = {}) {
  await call("login", { activation: env.B3D_ACTIVACION, password: randomUUID() });
  return call(
    "coupons",
    { code: "maker", active: true, value: 20, type: "percent", ...overrides },
    true,
  );
}
test("la cotización respeta el límite y un reintento de pedido solo cuenta una vez", async () => {
  expect((await promo({ limit: 1 })).statusCode).toBe(200);
  const q = await call("quote", { code: " maker ", items });
  expect(q.data).toMatchObject({
    couponCode: "MAKER",
    couponAmount: 48,
    totalFinal: 192,
    volumeAmount: 0,
    descuento15: false,
  });
  const order = { ...body, coupon: "maker", total: 192 };
  expect((await call("order", { ...order, total: 1 })).statusCode).toBe(409);
  expect((await call("order", order)).statusCode).toBe(200);
  expect((await call("order", order)).statusCode).toBe(200);
  expect((await call("coupons", undefined, true)).data.coupons[0].used).toBe(1);
  expect((await call("quote", { code: "maker", items })).data.error).toMatch(/límite/);
  expect((await call("catalog")).data).toEqual({ products: [product], social: { whatsapp: contact } });
  expect(db.get("orders/" + order.id + ".json").amounts).toMatchObject({
    couponCode: "MAKER",
    totalFinal: 192,
  });
});
test("se conserva el mejor precio o se aplica la acumulación solo al saldo", async () => {
  await promo({ value: 10 });
  const calc = async () => (await call("quote", { items, code: "maker" })).data;
  expect((await calc()).error).toMatch(/cantidad/);
  await call(
    "coupons",
    { edit: true, code: "MAKER", active: true, type: "percent", value: 10, stack: true },
    true,
  );
  expect(await calc()).toMatchObject({
    couponAmount: 20.4,
    totalFinal: 183.6,
    volumeAmount: 36,
    descuentoMonto: 56.4,
  });
  await call(
    "coupons",
    { edit: true, code: "MAKER", active: true, type: "percent", value: 10, stack: true, cap: 5 },
    true,
  );
  expect((await calc()).totalFinal).toBe(199);
});
test("los cupones de envío quitan el recargo y no consumen usos cuando ya es gratis", async () => {
  await promo({ type: "shipping" });
  const q = await call("quote", {
    code: "maker",
    items: [{ ...items[0], qty: 2 }],
    payment: "Contra entrega",
  });
  expect(q.data).toMatchObject({ totalFinal: 40, envio: 0, contraEntregaExtra: 0, shippingSaving: 43 });
  expect((await call("quote", { items, code: "maker" })).data.error).toMatch(/ya tiene envío gratis/);
});
test("monto fijo, mínimo, productos, fechas y estado del cupón", async () => {
  const selected = [{ ...items[0], qty: 1 }];
  const edit = async (data) =>
    call(
      "coupons",
      { code: "MAKER", type: "fixed", active: true, value: 50, edit: true, ...data },
      true,
    );
  await promo({ min: 21 });
  const q = async () => (await call("quote", { code: "maker", items: selected })).data;
  expect((await q()).error).toMatch(/mínima/);
  await edit({ scope: "product:t" });
  expect(await q()).toMatchObject({ totalFinal: 39, couponAmount: 20 });
  await edit({ scope: "category:Llavero" });
  expect((await q()).error).toMatch(/no aplica/);
  await edit({ end: "2020-01-01" });
  expect((await q()).error).toMatch(/vigencia/);
  expect((await edit({ start: "2026-02-30" })).statusCode).toBe(400);
  await edit({ active: false });
  expect((await q()).error).toMatch(/vigencia/);
});
test("una escritura fallida del pedido libera el uso reservado", async () => {
  await promo({ limit: 1 });
  const writeOriginal = write.getMockImplementation();
  write.mockImplementationOnce(writeOriginal).mockRejectedValueOnce(new BlobPreconditionFailedError());
  expect((await call("order", { ...body, coupon: "MAKER", total: 192 })).statusCode).toBe(409);
  expect(db.get("coupons.json")[0].uses).toHaveLength(0);
});
test("los banners guardados respetan el catálogo y el orden elegido", async () => {
  const banner = { title: "Colección", subtitle: "", cta: "Ver", target: "product:t", active: true };
  await call("login", { activation: env.B3D_ACTIVACION, password: randomUUID() });
  expect(
    (await call("banners", { banners: [{ ...banner, start: "2031-01-02", end: "2031-01-01" }] }, true))
      .statusCode,
  ).toBe(400);
  expect((await call("banners", { banners: [banner] }, true)).statusCode).toBe(200);
  expect((await call("catalog")).data).toEqual({
    banners: [banner],
    products: [product],
    social: { whatsapp: contact },
  });
});

test("la configuración de inicio no sustituye productos, banners ni redes", async () => {
  const config = structuredClone(initialHome);
  config.sections.reverse();
  config.collections[1].ids.push("t");
  config.videos.push({
    url: "https://youtu.be/abcdefghijk",
    title: "Impresión",
    poster: "",
    productId: "t",
  });
  const start = structuredClone(db.get("catalog.json"));
  await call("login", { activation: env.B3D_ACTIVACION, password: randomUUID() });
  expect((await call("home", config, true)).statusCode).toBe(200);
  expect((await call("catalog")).data).toEqual({ ...start, home: config });
  await call("product", { ...product, name: "Tortuga articulada" }, true);
  expect((await call("catalog")).data.home).toEqual(config);
});
test("la portada rechaza secciones duplicadas y vídeos sin destino compatible", async () => {
  await call("login", { activation: env.B3D_ACTIVACION, password: randomUUID() });
  const config = structuredClone(initialHome);
  config.sections[0] = config.sections[1];
  expect((await call("home", config, true)).statusCode).toBe(400);
  expect(
    (
      await call(
        "home",
        {
          ...initialHome,
          videos: [{ title: "Prueba", url: "https://example.org/", poster: "", productId: "" }],
        },
        true,
      )
    ).statusCode,
  ).toBe(400);
  expect((await call("videoUpload", { type: "image/png" }, true)).statusCode).toBe(400);
  expect((await call("video", undefined, false, { id: randomUUID() + ".mp4" })).statusCode).toBe(404);
});
test("las colecciones admiten variantes del nombre, productos elegidos y categoría residual", () => {
  const groups = structuredClone(initialHome.collections);
  const keyring = { id: "1", category: "Llaveros" };
  expect(belongs(keyring, groups[1], groups)).toBe(true);
  expect(belongs(keyring, groups[3], groups)).toBe(false);
  expect(belongs({ id: "2", category: "Cajas" }, groups[3], groups)).toBe(true);
  groups[0].ids.push("1");
  expect(belongs(keyring, groups[0], groups)).toBe(true);
});
test("los videos aceptan archivos y Shorts sin insertar enlaces como HTML", () => {
  const link = videoSource("https://www.youtube.com/shorts/abcdefghijk?feature=share");
  expect(link.src).toBe("https://www.youtube-nocookie.com/embed/abcdefghijk?autoplay=1");
  expect(videoSource("https://example.org/video.mp4?x=1").src).toBe("https://example.org/video.mp4?x=1");
  expect(videoSource("http://example.org/a.webm")).toBeNull();
  expect(videoSource("https://youtube.com/watch?v=incorrecto")).toBeNull();
});
test("solo una reseña por pedido entregado y revisión de texto y foto antes de publicar", async () => {
  await call("order", body);
  const photo = Buffer.from([255, 216, 255, 217]);
  const review = {
    id: body.id,
    rating: 5,
    comment: "Me gustó",
    author: "Ana M.",
    photo: photo.toString("base64"),
  };
  expect((await call("review", review)).statusCode).toBe(409);
  await call("login", { activation: env.B3D_ACTIVACION, password: randomUUID() });
  await call("status", { id: body.id, status: "Entregado", guide: "" }, true);
  expect((await call("review", { ...review, rating: 6 })).statusCode).toBe(400);
  expect((await call("review", review)).statusCode).toBe(200);
  expect((await call("review", review)).statusCode).toBe(409);
  expect((await call("reviews")).data.reviews).toHaveLength(0);
  const r = (await call("moderate", undefined, true)).data.reviews[0];
  expect(r.status).toBe("pending");
  expect((await call("reviewPhoto", undefined, false, { id: r.id })).statusCode).toBe(404);
  expect((await call("reviewPhoto", undefined, true, { id: r.id })).bytes).toEqual(photo);
  await call("moderate", { id: r.id, status: "published", reply: "¡Gracias!" }, true);
  const publicData = (await call("reviews")).data;
  expect(publicData.reviews).toEqual([
    {
      author: "Ana M.",
      rating: 5,
      comment: review.comment,
      id: r.id,
      date: r.date,
      reply: "¡Gracias!",
      photo: r.photo,
    },
  ]);
  expect(JSON.stringify(publicData)).not.toContain(body.id);
  expect((await call("reviewPhoto", undefined, false, { id: r.id })).bytes).toEqual(photo);
  await call("moderate", { id: r.id, status: "hidden", reply: "" }, true);
  expect((await call("reviews")).data.reviews).toHaveLength(0);
  expect((await call("reviewPhoto", undefined, false, { id: r.id })).statusCode).toBe(404);
});
