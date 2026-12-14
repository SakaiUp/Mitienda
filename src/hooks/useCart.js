import { useState, useEffect } from "react";
import { restoreCart, resolveCart, totals, lineKey } from "../utils/cart";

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
  function add(product, qty, color) {
    const row = {
      id: product.id,
      qty,
      previousPrice: Number(product.price),
      ...(color ? { color } : {}),
    };
    const same = (i) => lineKey(i) === lineKey(row);

    setItems((prev) =>
      prev.some((i) => same(i))
        ? prev.map((i) => (same(i) ? { ...i, qty: i.qty + qty } : i))
        : [...prev, row],
    );
  }
  function acceptPrices() {
    setItems((prev) =>
      prev.map((item) => {
        const update = resolved.changed.find((i) => lineKey(i) === lineKey(item));
        return update ? { ...item, previousPrice: update.price } : item;
      }),
    );
  }
  const removeFromCart = (id) => setItems((prev) => prev.filter((i) => lineKey(i) !== id));
  const changeQty = (id, delta) =>
    setItems((prev) =>
      prev.map((i) => (lineKey(i) === id ? { ...i, qty: Math.max(1, i.qty + delta) } : i)),
    );
  return {
    ...resolved,
    clear: () => setItems([]),
    totals: totals(resolved.cart, metodoPago),
    add,
    acceptPrices,
    removeFromCart,
    changeQty,
  };
}
