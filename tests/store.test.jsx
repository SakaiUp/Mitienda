// @vitest-environment jsdom
import { api } from "../src/services/api";
vi.mock("../src/services/api", () => ({ api: vi.fn() }));
import { afterEach, beforeEach, test, vi, expect } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import Catalogo from "../src/App";
import { watchProducts, watchSocial } from "../src/services/firebase";

vi.mock("../src/services/firebase", () => ({ watchProducts: vi.fn(), watchSocial: vi.fn() }));
const product = { id: "a", name: "Llavero", price: 20, category: "3D" };
const openCart = () => fireEvent.click(screen.getByText("Carrito"));
const checkout = () => screen.getByText(/Pedir por WhatsApp/);
beforeEach(() => {
  localStorage.clear();
  watchProducts.mockImplementation((next) => {
    next([product], false);
    return vi.fn();
  });
  watchSocial.mockImplementation((next) => {
    next({ whatsapp: "https://wa.me/50255550000" }, false);
    return vi.fn();
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

test("el pedido usa el nuevo precio aceptado, el contacto vigente y el total visible", async () => {
  api.mockImplementationOnce(async (_, body) => ({ id: body.id }));
  localStorage.setItem("b3d_cart", JSON.stringify([{ ...product, qty: 12, price: 15 }]));
  render(<Catalogo />);
  openCart();
  expect(checkout().disabled).toBe(true);
  fireEvent.click(screen.getByText("Aceptar precios actualizados"));
  fireEvent.click(screen.getByText(/Datos de envío/));
  for (const [placeholder, value] of [
    [/Tu nombre/, "Ana"],
    [/Número de celular/, "12345678"],
    [/Dirección de entrega/, "Zona 1 & 2"],
  ]) {
    fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });
  }
  fireEvent.click(screen.getByText(/Método de pago/));
  fireEvent.click(screen.getByText(/Contra entrega/));
  act(() => watchSocial.mock.calls[0][0]({ whatsapp: "https://wa.me/50255551111" }, false));
  expect(screen.getByText("Q204.00", { selector: "span" })).toBeTruthy();
  fireEvent.click(checkout());
  const url = new URL((await screen.findByText("Continuar en WhatsApp")).href);
  expect(url.pathname).toBe("/50255551111");
  expect(url.searchParams.get("text")).toContain("Total: Q204.00");
  expect(url.searchParams.get("text")).toContain("Zona 1 & 2");
});

test("un cambio en vivo o una baja requiere revisar el carrito", () => {
  render(<Catalogo />);
  fireEvent.click(screen.getByText(/Agregar 🛒/));
  openCart();
  const update = watchProducts.mock.calls[0][0];
  act(() => update([{ ...product, price: 25 }], false));
  expect(checkout().disabled).toBe(true);
  act(() => update([], false));
  expect(screen.queryByText(/Pedir por WhatsApp/)).toBeNull();
  fireEvent.click(screen.getByText("Retirar del carrito"));
  expect(screen.getByText("Tu carrito está vacío")).toBeTruthy();
});

test("un error permite reintentar y se distingue de un catálogo vacío", () => {
  watchProducts
    .mockImplementationOnce((next, fail) => {
      fail();
      return vi.fn();
    })
    .mockImplementationOnce((next) => {
      next([], false);
      return vi.fn();
    });
  render(<Catalogo />);
  expect(screen.queryByText(/No hay productos/)).toBeNull();
  fireEvent.click(screen.getByText("Reintentar"));
  expect(screen.getByText(/No hay productos/)).toBeTruthy();
});

test("un carrito sin ahorro no anuncia descuentos y espera un contacto válido", () => {
  watchSocial.mockImplementationOnce((next) => {
    next({}, false);
    return vi.fn();
  });
  watchProducts.mockImplementationOnce((next) => {
    next([{ ...product, price: 40 }], false);
    return vi.fn();
  });
  localStorage.setItem("b3d_cart", JSON.stringify([{ id: "a", qty: 20 }]));
  render(<Catalogo />);
  openCart();
  expect(screen.getByText(/Ningún artículo/)).toBeTruthy();
  expect(screen.queryByText(/-Q0.00/)).toBeNull();
  expect(checkout().disabled).toBe(true);
});

test("la copia local no permite pedir hasta que Firestore confirma el catálogo", () => {
  watchProducts.mockImplementationOnce((next) => {
    next([product], true);
    return vi.fn();
  });
  localStorage.setItem("b3d_cart", JSON.stringify([{ id: "a", qty: 1 }]));
  render(<Catalogo />);
  openCart();
  expect(screen.queryByText(/Pedir por WhatsApp/)).toBeNull();
  const update = watchProducts.mock.calls[0][0];
  act(() => update([product], false));
  expect(checkout().disabled).toBe(false);
  act(() => update([product], true));
  expect(screen.queryByText(/Pedir por WhatsApp/)).toBeNull();
});

test("desde el detalle se añade la cantidad elegida y se conserva el carrito", () => {
  render(<Catalogo />);
  fireEvent.click(screen.getByText("Llavero"));
  fireEvent.click(screen.getAllByText("+").at(-1));
  fireEvent.click(screen.getByText(/Agregar al carrito/));
  openCart();
  expect(screen.getByText("Q79.00")).toBeTruthy();
  expect(JSON.parse(localStorage.getItem("b3d_cart"))).toEqual([{ id: "a", qty: 2, previousPrice: 20 }]);
});

test("el enlace directo permite elegir dos colores y modificar solo uno", () => {
  history.replaceState(null, "", "/producto/a");
  watchProducts.mockImplementationOnce((next) => {
    next([{ ...product, colors: ["Rojo", "Azul"] }], false);
    return vi.fn();
  });
  render(<Catalogo />);
  expect(screen.getByText(/Agregar al carrito/).disabled).toBe(true);
  for (const color of ["Azul", "Rojo"]) {
    if (color === "Rojo") fireEvent.click(screen.getByText("Elegir color"));
    expect(location.pathname).toBe("/producto/a");
    fireEvent.click(screen.getByText(color));
    fireEvent.click(screen.getByText(/Agregar al carrito/));
  }
  openCart();
  fireEvent.click(screen.getAllByText("+").at(-1));
  const saved = JSON.parse(localStorage.getItem("b3d_cart"));
  expect(saved.map((i) => [i.color, i.qty])).toEqual([
    ["Azul", 1],
    ["Rojo", 2],
  ]);
});

test("un reintento del mismo pedido conserva la referencia sin guardar la dirección", async () => {
  const { requestId } = await import("../src/services/requestId");
  const ref = { current: {} };
  const key = "Datos de entrega de prueba";
  const id = await requestId(key, ref);
  expect(await requestId(key, ref)).toBe(id);
  expect(await requestId("Otro pedido", ref)).not.toBe(id);
  expect(sessionStorage.getItem("order_attempt") || "").not.toContain(key);
});
