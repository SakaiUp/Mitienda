import { useState } from "react";
import { useCart } from "./hooks/useCart";
import { useStore } from "./hooks/useStore";
import { deleteProduct, saveSocial, storeProduct } from "./services/firebase";
import { whatsappUrl } from "./services/whatsapp";
import StoreHeader from "./components/StoreHeader";
import AdminDialogs from "./components/AdminDialogs";
import ProductList from "./components/ProductList";
import ProductDetail from "./components/ProductDetail";
import Cart from "./components/Cart";
import Promotions from "./components/Promotions";
const SECRET_PIN = "1875";
export default function Catalogo() {
  const { catalog, social } = useStore();
  const products = catalog.data;
  const redes = social.data;
  const contact = social.status === "ready" ? whatsappUrl(redes.whatsapp) : "";
  const [cartOpen, setCartOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState(null);
  const [form, setForm] = useState({
    name: "",
    price: "",
    category: "",
    emoji: "🛍️",
    description: "",
    descLarga: "",
    dimensiones: "",
    tiempoEntrega: "",
    stock: "",
    imageUrl: "",
    foto2: "",
    foto3: "",
    foto4: "",
  });
  const [isAdmin, setIsAdmin] = useState(false);
  const [pinModal, setPinModal] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [saving, setSaving] = useState(false);
  const [metodoPago, setMetodoPago] = useState("");
  const [categoriaFiltro, setCategoriaFiltro] = useState("Todos");

  const [detailId, setDetailId] = useState(null);
  const productoDetalle = catalog.status === "ready" && products.find((p) => p.id === detailId);
  const setProductoDetalle = (p) => setDetailId(p?.id);
  const basket = useCart(products, metodoPago);
  const totals = basket.totals;
  const { cartCount } = totals;
  const [redesModal, setRedesModal] = useState(false);
  const [redesForm, setRedesForm] = useState({ whatsapp: "", facebook: "", tiktok: "" });
  const [qtys, setQtys] = useState({});
  const showToast = (msg, color = "#10b981") => {
    setToast({ msg, color });
    setTimeout(() => setToast(null), 2500);
  };

  const requirePin = (action) => {
    if (isAdmin) {
      runAction(action);
      return;
    }
    setPendingAction(action);
    setPinInput("");
    setPinError(false);
    setPinModal(true);
  };

  const submitPin = () => {
    if (pinInput === SECRET_PIN) {
      setIsAdmin(true);
      setPinModal(false);
      setPinError(false);
      runAction(pendingAction);
      setPendingAction(null);
    } else {
      setPinError(true);
      setPinInput("");
    }
  };

  const runAction = (action) => {
    if (!action) return;
    if (action === "add") {
      setEditProduct(null);
      setForm({
        name: "",
        price: "",
        category: "",
        emoji: "🛍️",
        description: "",
        descLarga: "",
        dimensiones: "",
        tiempoEntrega: "",
        stock: "",
        imageUrl: "",
        foto2: "",
        foto3: "",
        foto4: "",
      });
      setModalOpen(true);
    } else if (action.type === "edit") {
      const p = action.p;
      setEditProduct(p);
      setForm({
        name: p.name,
        price: p.price,
        category: p.category,
        emoji: p.emoji,
        description: p.description,
        descLarga: p.descLarga || "",
        dimensiones: p.dimensiones || "",
        tiempoEntrega: p.tiempoEntrega || "",
        stock: p.stock,
        imageUrl: p.imageUrl || "",
        foto2: p.foto2 || "",
        foto3: p.foto3 || "",
        foto4: p.foto4 || "",
      });
      setModalOpen(true);
    } else if (action.type === "delete") {
      deleteProduct(action.id)
        .then(() => {
          basket.removeFromCart(action.id);
          showToast("Producto eliminado", "#ef4444");
        })
        .catch(() => showToast("Error al eliminar", "#ef4444"));
    }
  };

  const logout = () => {
    setIsAdmin(false);
    showToast("Sesión admin cerrada 🔒", "#6b7280");
  };
  const getQty = (id) => qtys[id] || 1;
  const changeProductQty = (id, delta) =>
    setQtys((prev) => ({ ...prev, [id]: Math.max(1, (prev[id] || 1) + delta) }));

  const addToCart = (product) => {
    const qty = getQty(product.id);
    basket.add(product, qty);
    showToast(`¡${product.name} x${qty} añadido! 🛒`);
  };
  const saveProduct = async () => {
    if (!form.name || !form.price) return showToast("Completa nombre y precio", "#ef4444");

    if (
      !Number.isFinite(Number(form.price)) ||
      Number(form.price) <= 0 ||
      !/^\d+(\.\d{1,2})?$/.test(String(form.price))
    )
      return showToast("Usa un precio positivo con hasta dos decimales", "#ef4444");
    setSaving(true);
    const data = {
      name: form.name,
      price: parseFloat(form.price),
      category: form.category,
      emoji: form.emoji || "🛍️",
      description: form.description,
      descLarga: form.descLarga || "",
      dimensiones: form.dimensiones || "",
      tiempoEntrega: form.tiempoEntrega || "",
      stock: parseInt(form.stock) || 0,
      imageUrl: form.imageUrl || "",
      foto2: form.foto2 || "",
      foto3: form.foto3 || "",
      foto4: form.foto4 || "",
    };
    try {
      await storeProduct(editProduct?.id, data);
      showToast(editProduct ? "¡Producto actualizado! ✏️" : "¡Producto agregado! 🎉");
      setModalOpen(false);
    } catch {
      showToast("Error al guardar. Revisa Firestore.", "#ef4444");
    } finally {
      setSaving(false);
    }
  };

  const saveRedes = async () => {
    if (redesForm.whatsapp && !whatsappUrl(redesForm.whatsapp))
      return showToast("Usa https://wa.me/ seguido del número con código de país", "#ef4444");
    try {
      await saveSocial(redesForm);
    } catch {
      return showToast("No se pudieron guardar las redes", "#ef4444");
    }
    showToast("¡Redes actualizadas! 🎉");
    setRedesModal(false);
  };

  const categorias = ["Todos", ...Array.from(new Set(products.map((p) => p.category).filter(Boolean)))];
  const filtered = products.filter((p) => {
    const matchSearch =
      p.name?.toLowerCase().includes(search.toLowerCase()) ||
      p.category?.toLowerCase().includes(search.toLowerCase());
    const matchCategoria = categoriaFiltro === "Todos" || p.category === categoriaFiltro;
    return matchSearch && matchCategoria;
  });

  const inputCls = "bg-gray-800 border-gray-700 text-white placeholder-gray-500";

  return (
    <div
      className="min-h-screen bg-gray-950 text-white pb-20"
      style={{ fontFamily: "'Segoe UI', sans-serif" }}
    >
      {/* Toast */}
      {toast && (
        <div
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[70] px-5 py-3 rounded-2xl text-white font-bold shadow-2xl text-sm"
          style={{ background: toast.color, animation: "slideIn 0.3s ease" }}
        >
          {toast.msg}
        </div>
      )}

      <Promotions totals={totals} />

      <StoreHeader
        totals={totals}
        search={search}
        setSearch={setSearch}
        isAdmin={isAdmin}
        requirePin={requirePin}
        logout={logout}
        setCartOpen={setCartOpen}
        redes={redes}
        contact={contact}
        onEditSocial={
          social.status === "ready"
            ? () => {
                setRedesForm(redes);
                setRedesModal(true);
              }
            : null
        }
        categorias={categorias}
        categoriaFiltro={categoriaFiltro}
        setCategoriaFiltro={setCategoriaFiltro}
      />
      <ProductList
        catalog={catalog}
        filtered={filtered}
        search={search}
        isAdmin={isAdmin}
        requirePin={requirePin}
        setProductoDetalle={setProductoDetalle}
        getQty={getQty}
        changeProductQty={changeProductQty}
        addToCart={addToCart}
        categoriaFiltro={categoriaFiltro}
      />
      {/* Navegación inferior */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-gray-950 border-t border-gray-800 px-6 py-2">
        <div className="max-w-2xl mx-auto flex items-center justify-around">
          <button className="flex flex-col items-center gap-0.5 text-violet-400">
            <span className="text-xl">🏠</span>
            <span className="text-xs font-bold">Inicio</span>
          </button>
          <button
            onClick={() => setCategoriaFiltro("Todos")}
            className="flex flex-col items-center gap-0.5 text-gray-500 hover:text-gray-300 transition"
          >
            <span className="text-xl">📦</span>
            <span className="text-xs font-bold">Categorías</span>
          </button>
          <button
            onClick={() => setCartOpen(true)}
            className="relative flex flex-col items-center gap-0.5 text-gray-500 hover:text-gray-300 transition"
          >
            <span className="text-xl">🛒</span>
            <span className="text-xs font-bold">Carrito</span>
            {cartCount > 0 && (
              <span className="absolute -top-1 right-2 bg-pink-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-black">
                {cartCount}
              </span>
            )}
          </button>
          <button
            disabled={!contact}
            onClick={() => contact && window.open(contact, "_blank")}
            className="flex flex-col items-center gap-0.5 text-gray-500 hover:text-gray-300 transition"
          >
            <span className="text-xl">💬</span>
            <span className="text-xs font-bold">Contacto</span>
          </button>
        </div>
      </nav>

      {productoDetalle && (
        <ProductDetail
          productoDetalle={productoDetalle}
          setProductoDetalle={setProductoDetalle}
          products={products}
          setCartOpen={setCartOpen}
          cartCount={cartCount}
          changeProductQty={changeProductQty}
          getQty={getQty}
          addToCart={addToCart}
        />
      )}
      <Cart
        cartOpen={cartOpen}
        setCartOpen={setCartOpen}
        basket={basket}
        catalog={catalog}
        social={social}
        contact={contact}
        showToast={showToast}
        metodoPago={metodoPago}
        setMetodoPago={setMetodoPago}
        inputCls={inputCls}
      />
      <AdminDialogs
        redesModal={redesModal}
        setRedesModal={setRedesModal}
        redesForm={redesForm}
        setRedesForm={setRedesForm}
        saveRedes={saveRedes}
        inputCls={inputCls}
        pinModal={pinModal}
        setPinModal={setPinModal}
        pinInput={pinInput}
        setPinInput={setPinInput}
        pinError={pinError}
        setPinError={setPinError}
        submitPin={submitPin}
        modalOpen={modalOpen}
        setModalOpen={setModalOpen}
        editProduct={editProduct}
        form={form}
        setForm={setForm}
        saving={saving}
        saveProduct={saveProduct}
      />
      <style>{`
        @keyframes slideIn { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes popIn { from { opacity: 0; transform: scale(0.5); } to { opacity: 1; transform: scale(1); } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes truckAnim { 0% { transform: translateX(-200px); opacity: 0; } 30% { transform: translateX(0); opacity: 1; } 70% { transform: translateX(0); opacity: 1; } 100% { transform: translateX(200px); opacity: 0; } }
        @keyframes bounce { from { transform: translateY(0) scale(1); } to { transform: translateY(-15px) scale(1.1); } }
        @keyframes confetiFall { 0% { transform: translateY(0) rotate(0deg); opacity: 1; } 100% { transform: translateY(100vh) rotate(720deg); opacity: 0; } }
        .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      `}</style>
    </div>
  );
}
