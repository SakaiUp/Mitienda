export default function AdminDialogs({
  redesModal,
  setRedesModal,
  redesForm,
  setRedesForm,
  saveRedes,
  inputCls,
  pinModal,
  setPinModal,
  pinInput,
  setPinInput,
  pinError,
  setPinError,
  submitPin,
  modalOpen,
  setModalOpen,
  editProduct,
  form,
  setForm,
  saving,
  saveProduct,
}) {
  return (
    <>
      {/* Modal Redes */}
      {redesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setRedesModal(false)}
          />
          <div className="relative w-full max-w-md rounded-3xl p-6 shadow-2xl bg-gray-900 border border-gray-800">
            <h2 className="font-black text-xl mb-5">📱 Editar Redes Sociales</h2>
            <div className="space-y-3">
              {[
                {
                  key: "whatsapp",
                  label: "WhatsApp",
                  icon: "https://i.imgur.com/uZvUAKT.png",
                  placeholder: "https://wa.me/502...",
                },
                {
                  key: "facebook",
                  label: "Facebook",
                  icon: "https://i.imgur.com/7QH2a3k.png",
                  placeholder: "https://facebook.com/tupagina",
                },
                {
                  key: "tiktok",
                  label: "TikTok",
                  icon: "https://i.imgur.com/ueKiFWH.png",
                  placeholder: "https://tiktok.com/@tuusuario",
                },
              ].map(({ key, label, icon, placeholder }) => (
                <div key={key}>
                  <label className="text-xs font-bold mb-1 flex items-center gap-2 text-gray-400">
                    <img src={icon} className="w-4 h-4" />
                    {label}
                  </label>
                  <input
                    type="text"
                    placeholder={placeholder}
                    value={redesForm[key] || ""}
                    onChange={(e) => setRedesForm((f) => ({ ...f, [key]: e.target.value }))}
                    className={`w-full px-4 py-2.5 rounded-xl border border-gray-700 text-sm outline-none focus:ring-2 focus:ring-violet-500 transition ${inputCls}`}
                  />
                </div>
              ))}
              <div className="border-t border-gray-700 pt-3">
                <p className="text-xs font-black text-gray-300 mb-2">📝 Texto del banner</p>
                <div>
                  <label className="text-xs font-bold mb-1 block text-gray-400">Título principal</label>
                  <input
                    type="text"
                    placeholder="Ej: Llaveros 3D personalizados"
                    value={redesForm.bannerTitulo || ""}
                    onChange={(e) => setRedesForm((f) => ({ ...f, bannerTitulo: e.target.value }))}
                    className={`w-full px-4 py-2.5 rounded-xl border border-gray-700 text-sm outline-none focus:ring-2 focus:ring-violet-500 transition ${inputCls}`}
                  />
                </div>
                <div className="mt-2">
                  <label className="text-xs font-bold mb-1 block text-gray-400">Subtítulo</label>
                  <input
                    type="text"
                    placeholder="Ej: 🚚 6 uds = Envío gratis · 🎉 12–19 uds = 15% · 🎊 20+ uds = 25%..."
                    value={redesForm.bannerSub || ""}
                    onChange={(e) => setRedesForm((f) => ({ ...f, bannerSub: e.target.value }))}
                    className={`w-full px-4 py-2.5 rounded-xl border border-gray-700 text-sm outline-none focus:ring-2 focus:ring-violet-500 transition ${inputCls}`}
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button
                onClick={() => setRedesModal(false)}
                className="flex-1 py-2.5 rounded-xl font-bold text-sm bg-gray-800 hover:bg-gray-700 transition"
              >
                Cancelar
              </button>
              <button
                onClick={saveRedes}
                className="flex-1 py-2.5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-violet-500 to-pink-500 hover:opacity-90 transition"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal PIN */}
      {pinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setPinModal(false)}
          />
          <div className="relative w-full max-w-xs rounded-3xl p-6 shadow-2xl text-center bg-gray-900 border border-gray-800">
            <div className="text-5xl mb-3">🔐</div>
            <h2 className="font-black text-xl mb-1">Acceso administrador</h2>
            <p className="text-sm mb-4 text-gray-400">Ingresa tu PIN para continuar</p>
            <input
              type="password"
              maxLength={8}
              placeholder="• • • •"
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setPinError(false);
              }}
              onKeyDown={(e) => e.key === "Enter" && submitPin()}
              className={`w-full px-4 py-3 rounded-xl border text-center text-xl tracking-widest font-black outline-none focus:ring-2 transition mb-1 bg-gray-800 text-white placeholder-gray-600 ${pinError ? "border-red-500 focus:ring-red-500" : "border-gray-700 focus:ring-violet-500"}`}
              autoFocus
            />
            {pinError && <p className="text-red-400 text-xs font-bold mb-2">PIN incorrecto.</p>}
            <div className="flex gap-3 mt-3">
              <button
                onClick={() => setPinModal(false)}
                className="flex-1 py-2.5 rounded-xl font-bold text-sm bg-gray-800 hover:bg-gray-700 transition"
              >
                Cancelar
              </button>
              <button
                onClick={submitPin}
                className="flex-1 py-2.5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-violet-500 to-pink-500 hover:opacity-90 transition"
              >
                Entrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Agregar/Editar */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative w-full max-w-md rounded-3xl p-6 shadow-2xl bg-gray-900 border border-gray-800 max-h-screen overflow-y-auto">
            <h2 className="font-black text-xl mb-5">
              {editProduct ? "✏️ Editar Producto" : "🆕 Nuevo Producto"}
            </h2>
            <div className="space-y-3">
              {[
                { label: "Nombre", key: "name", placeholder: "Ej: Llavero Galaxia", type: "text" },
                { label: "Precio (Q)", key: "price", placeholder: "Ej: 29.99", type: "number" },
                {
                  label: "Categoría",
                  key: "category",
                  placeholder: "Ej: Animales, Series...",
                  type: "text",
                },
                { label: "Emoji (si no hay foto)", key: "emoji", placeholder: "🛍️", type: "text" },
                { label: "Stock", key: "stock", placeholder: "Ej: 100", type: "number" },
              ].map(({ label, key, placeholder, type }) => (
                <div key={key}>
                  <label className="text-xs font-bold mb-1 block text-gray-400">{label}</label>
                  <input
                    type={type}
                    placeholder={placeholder}
                    value={form[key]}
                    onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                    className={`w-full px-4 py-2.5 rounded-xl border border-gray-700 text-sm outline-none focus:ring-2 focus:ring-violet-500 transition ${inputCls}`}
                  />
                </div>
              ))}
              <div>
                <label className="text-xs font-bold mb-1 block text-gray-400">
                  URL foto principal <span className="text-violet-400">(Imgur)</span>
                </label>
                <input
                  type="text"
                  placeholder="https://i.imgur.com/ejemplo.jpg"
                  value={form.imageUrl}
                  onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                  className={`w-full px-4 py-2.5 rounded-xl border border-gray-700 text-sm outline-none focus:ring-2 focus:ring-violet-500 transition ${inputCls}`}
                />
                {form.imageUrl && (
                  <img
                    src={form.imageUrl}
                    alt="preview"
                    className="mt-2 w-full h-32 object-contain rounded-xl border border-gray-700 bg-gray-800"
                    onError={(e) => (e.target.style.display = "none")}
                  />
                )}
              </div>
              {["foto2", "foto3", "foto4"].map((key, i) => (
                <div key={key}>
                  <label className="text-xs font-bold mb-1 block text-gray-400">
                    URL foto extra {i + 2} <span className="text-gray-500">(opcional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="https://i.imgur.com/ejemplo.jpg"
                    value={form[key]}
                    onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                    className={`w-full px-4 py-2.5 rounded-xl border border-gray-700 text-sm outline-none focus:ring-2 focus:ring-violet-500 transition ${inputCls}`}
                  />
                </div>
              ))}
              <div>
                <label className="text-xs font-bold mb-1 block text-gray-400">Descripción corta</label>
                <textarea
                  placeholder="Resumen breve..."
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className={`w-full px-4 py-2.5 rounded-xl border border-gray-700 text-sm outline-none focus:ring-2 focus:ring-violet-500 transition resize-none h-16 ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-xs font-bold mb-1 block text-gray-400">
                  Descripción larga <span className="text-gray-500">(colores, material...)</span>
                </label>
                <textarea
                  placeholder="Descripción detallada..."
                  value={form.descLarga}
                  onChange={(e) => setForm((f) => ({ ...f, descLarga: e.target.value }))}
                  className={`w-full px-4 py-2.5 rounded-xl border border-gray-700 text-sm outline-none focus:ring-2 focus:ring-violet-500 transition resize-none h-24 ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-xs font-bold mb-1 block text-gray-400">Dimensiones</label>
                <input
                  type="text"
                  placeholder="Ej: 5cm x 3cm"
                  value={form.dimensiones}
                  onChange={(e) => setForm((f) => ({ ...f, dimensiones: e.target.value }))}
                  className={`w-full px-4 py-2.5 rounded-xl border border-gray-700 text-sm outline-none focus:ring-2 focus:ring-violet-500 transition ${inputCls}`}
                />
              </div>
              <div>
                <label className="text-xs font-bold mb-1 block text-gray-400">Tiempo de entrega</label>
                <input
                  type="text"
                  placeholder="Ej: 3-5 días hábiles"
                  value={form.tiempoEntrega}
                  onChange={(e) => setForm((f) => ({ ...f, tiempoEntrega: e.target.value }))}
                  className={`w-full px-4 py-2.5 rounded-xl border border-gray-700 text-sm outline-none focus:ring-2 focus:ring-violet-500 transition ${inputCls}`}
                />
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button
                onClick={() => setModalOpen(false)}
                disabled={saving}
                className="flex-1 py-2.5 rounded-xl font-bold text-sm bg-gray-800 hover:bg-gray-700 transition"
              >
                Cancelar
              </button>
              <button
                onClick={saveProduct}
                disabled={saving}
                className="flex-1 py-2.5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-violet-500 to-pink-500 hover:opacity-90 transition disabled:opacity-60"
              >
                {saving ? "Guardando..." : editProduct ? "Guardar cambios" : "Agregar producto"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
