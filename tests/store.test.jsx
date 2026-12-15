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
  fireEvent.click(screen.getByRole("button", { name: /Agregar al carrito/ }));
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

test("los favoritos se conservan al volver y la búsqueda acepta palabras sin tilde", () => {
  watchProducts.mockImplementation((next) => {
    next(
      [
        { ...product, name: "Dragón" },
        { ...product, id: "b", name: "Otro" },
      ],
      false,
    );
    return vi.fn();
  });
  const first = render(<Catalogo />);
  fireEvent.change(screen.getByLabelText("Buscar productos"), { target: { value: "dragon" } });
  expect(screen.getAllByRole("article")).toHaveLength(1);
  fireEvent.click(screen.getByLabelText("Guardar en favoritos Dragón"));
  first.unmount();
  render(<Catalogo />);
  fireEvent.click(screen.getByLabelText("Ver favoritos"));
  expect(screen.getAllByRole("article")).toHaveLength(1);
  expect(screen.getByLabelText("Quitar de favoritos Dragón")).toBeTruthy();
});
test("los banners se pueden recorrer y pausar", () => {
  vi.useFakeTimers();
  try {
    render(<Catalogo />);
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByText("Envío gratis")).toBeTruthy();
    fireEvent.click(screen.getByLabelText("Pausar"));
    act(() => vi.advanceTimersByTime(6000));
    expect(screen.getByText("Envío gratis")).toBeTruthy();
    fireEvent.click(screen.getByLabelText("Siguiente"));
    expect(screen.getByText("Hasta 25% menos")).toBeTruthy();
  } finally {
    vi.useRealTimers();
  }
});
test("el cupón se vuelve a validar al modificar el carrito", async () => {
  const { totals } = await import("../src/utils/cart");
  localStorage.setItem("b3d_cart", JSON.stringify([{ id: "a", qty: 1 }]));
  api.mockResolvedValueOnce({
    ...totals([{ price: 20, qty: 1 }]),
    couponCode: "MAKER",
    couponAmount: 5,
    totalFinal: 54,
    descuentoMonto: 5,
    volumeAmount: 0,
  });
  render(<Catalogo />);
  openCart();
  fireEvent.change(screen.getByLabelText("Código de descuento"), { target: { value: "maker" } });
  fireEvent.click(screen.getByText("Aplicar"));
  expect(await screen.findByText("Q54.00")).toBeTruthy();
  fireEvent.click(screen.getAllByText("+").at(-1));
  expect(screen.getByText(/Vuelve a aplicar/)).toBeTruthy();
  expect(checkout().disabled).toBe(true);
  fireEvent.change(screen.getByLabelText("Código de descuento"), { target: { value: "" } });
  expect(checkout().disabled).toBe(false);
  expect(screen.getByText("Q79.00")).toBeTruthy();
});

test("la portada abre colecciones sin alterar el catálogo completo", () => {
  watchProducts.mockImplementation((next) => {
    next(
      [
        { ...product, category: "Llaveros" },
        { ...product, id: "b", name: "Dragón", category: "Figura" },
      ],
      false,
    );
    return vi.fn();
  });
  render(<Catalogo />);
  fireEvent.click(screen.getByText("Figuras"));
  expect(screen.getAllByRole("article")).toHaveLength(1);
  expect(screen.getByText("Dragón")).toBeTruthy();
  fireEvent.click(screen.getByText(/Ver catálogo completo/));
  expect(screen.getAllByRole("article")).toHaveLength(2);
});
test("solo se carga el reproductor cuando se selecciona el video", () => {
  const home = {
    collections: [],
    sections: [{ key: "videos", active: true }],
    videos: [{ title: "Taller", url: "https://youtu.be/abcdefghijk", productId: "a" }],
  };
  watchSocial.mockImplementationOnce((next) => {
    next({ home }, false);
    return vi.fn();
  });
  render(<Catalogo />);
  const dialog = document.querySelector(".cinema");
  dialog.showModal = () => dialog.setAttribute("open", "");
  dialog.close = () => dialog.dispatchEvent(new Event("close"));
  expect(document.querySelector("iframe")).toBeNull();
  fireEvent.click(screen.getByLabelText("Reproducir Taller"));
  expect(screen.getByTitle("Taller").src).toContain("youtube-nocookie.com");
  fireEvent.click(screen.getByText("Ver producto"));
  expect(location.pathname).toEqual("/producto/a");
  expect(document.querySelector("iframe")).toBeNull();
  history.replaceState(null, "", "/");
});
