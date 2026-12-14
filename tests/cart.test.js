import { expect, test } from "vitest";
import { resolveCart, restoreCart, totals } from "../src/utils/cart";
import { whatsappUrl } from "../src/services/whatsapp";

test.each([
  [0, 0, 0],
  [1, 59, 0],
  [5, 139, 0],
  [6, 120, 0],
  [11, 220, 0],
  [12, 204, 36],
  [19, 323, 57],
  [20, 300, 100],
])("%i artículos a Q20", (qty, totalFinal, descuentoMonto) => {
  expect(totals([{ qty, price: 20 }])).toMatchObject({ totalFinal, descuentoMonto });
});

test("solo se paga el recargo contra entrega si hay envío de pago", () => {
  expect(totals([{ qty: 5, price: 20 }], "Contra entrega").totalFinal).toBe(143);
  expect(totals([{ qty: 6, price: 20 }], "Contra entrega").totalFinal).toBe(120);
});

test.each([12, 20])("sin promoción para %i productos caros", (qty) => {
  expect(totals([{ qty, price: 40 }])).toMatchObject({
    descuentoMonto: 0,
    descuento15: false,
    descuento25: false,
    pctDescuento: 0,
    totalFinal: qty * 40,
  });
});

test("todas las unidades cuentan, solo se descuenta hasta Q35 inclusive", () => {
  expect(
    totals([
      { qty: 11, price: 35.01 },
      { qty: 1, price: 35 },
    ]),
  ).toMatchObject({ descuentoMonto: 5.25, totalFinal: 414.86 });
});

test("redondea el ahorro a centavos antes de restarlo", () => {
  expect(
    totals([
      { qty: 19, price: 40 },
      { qty: 1, price: 20.02 },
    ]),
  ).toMatchObject({ descuentoMonto: 5.01, totalFinal: 775.01 });
});

test("migra el carrito anterior sin recuperar sus importes para el cobro", () => {
  const items = restoreCart(
    JSON.stringify([{ id: "a", name: "Viejo", qty: 2, price: 15 }, null, { id: "b", qty: -2 }]),
  );
  expect(items).toEqual([{ id: "a", qty: 2, previousPrice: 15 }]);
  const { cart, changed } = resolveCart(items, [{ id: "a", name: "Actual", price: 25 }]);
  expect(changed).toHaveLength(1);
  expect(cart).toEqual([{ id: "a", name: "Actual", price: 25, qty: 2 }]);
  expect(resolveCart(items, []).missing).toEqual([{ id: "a", qty: 2 }]);
});

test("normaliza el destino y sustituye el mensaje antiguo", () => {
  const url = whatsappUrl("https://api.whatsapp.com/send?phone=50255550000&text=Hola", "pedido & envío");
  expect(new URL(url).pathname).toBe("/50255550000");
  expect(new URL(url).searchParams.getAll("text")).toEqual(["pedido & envío"]);
  expect(whatsappUrl("")).toBe("");
  expect(whatsappUrl("https://wa.me/sin-numero")).toBe("");
});
