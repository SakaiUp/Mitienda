import { Buffer } from "node:buffer";
import { createHmac, randomBytes, timingSafeEqual, scrypt } from "node:crypto";
import { promisify } from "node:util";
import { env } from "node:process";
import { read, write } from "./storage.js";
import { check } from "./orders.js";
const derive = promisify(scrypt);
const duration = 8 * 3600;
const sign = (value) =>
  createHmac("sha256", env.B3D_SESSION_KEY)
    .update(String(env.VERCEL_ENV) + ":" + value)
    .digest("hex");
const same = (a, b) =>
  typeof a === "string" &&
  typeof b === "string" &&
  timingSafeEqual(Buffer.from(sign(a)), Buffer.from(sign(b)));
export function loggedIn(req) {
  const token = req.headers.cookie?.match(/(?:^|;\s*)b3d_admin=([^;]+)/)?.[1] || "";
  const [expires, proof] = token.split(".");
  return Number(expires) > Date.now() && same(proof, sign(expires));
}
export function cookie(res, clear = false) {
  const expiry = Date.now() + duration * 1000;
  res.setHeader(
    "Set-Cookie",
    "b3d_admin=" +
      (clear ? "" : expiry + "." + sign(expiry)) +
      "; Path=/api; Secure; HttpOnly; SameSite=Strict; Max-Age=" +
      (clear ? 0 : duration),
  );
}
export async function login({ password, activation }) {
  check(
    typeof password === "string" && password.length >= 12 && password.length <= 128,
    "Usa una contraseña de 12 a 128 caracteres.",
  );
  const existing = (await read("admin.json"))?.data;
  const salt = existing?.salt || randomBytes(16).toString("hex");
  if (!existing)
    check(
      env.B3D_ACTIVACION && same(activation, env.B3D_ACTIVACION),
      "Revisa tu código de activación.",
      401,
    );
  const hash = (
    await derive(password, salt, 64, { N: 65536, r: 8, p: 2, maxmem: 128 * 1024 * 1024 })
  ).toString("hex");
  if (!existing) await write("admin.json", { salt, hash });
  else check(same(existing.hash, hash), "Contraseña incorrecta.", 401);
}
