import { useState, useEffect } from "react";
import { restoreCart, resolveCart, totals } from "../utils/cart";

export function useCart(products, metodoPago) {
  const [items, setItems] = useState(() => {
    try {
      return restoreCart(localStorage.getItem("b3d_cart"));
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("b3d_cart", JSON.stringify(items));
    } catch {
      /* El carrito sigue disponible en memoria. */
    }
  }, [items]);

  const resolved = resolveCart(items, products);
  function add(product, qty) {
    setItems((prev) =>
      prev.some((i) => i.id === product.id)
        ? prev.map((i) => (i.id === product.id ? { ...i, qty: i.qty + qty } : i))
        : [...prev, { id: product.id, qty, previousPrice: Number(product.price) }],
    );
  }
  function acceptPrices() {
    setItems((prev) =>
      prev.map((item) => {
        const update = resolved.changed.find((i) => i.id === item.id);
        return update ? { ...item, previousPrice: update.price } : item;
      }),
    );
  }
  const removeFromCart = (id) => setItems((prev) => prev.filter((i) => i.id !== id));
  const changeQty = (id, delta) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, qty: Math.max(1, i.qty + delta) } : i)));
  return {
    ...resolved,
    totals: totals(resolved.cart, metodoPago),
    add,
    acceptPrices,
    removeFromCart,
    changeQty,
  };
}
