import { useState } from "react";
import { api } from "../services/api";

async function compress(file) {
  if (file.size > 25000000) throw Error("Elige una imagen de menos de 25 MB.");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.85).split(",")[1];
}
export default function PhotoFields({ form, setForm, saving, setSaving }) {
  const [error, fail] = useState("");
  const [busy, setBusy] = useState("");
  async function upload(event, key) {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = "";
    setSaving(true);
    setBusy(key);
    fail("");
    try {
      const { url } = await api("upload", { photo: await compress(file) });
      setForm((prev) => ({ ...prev, [key]: url }));
    } catch (e) {
      fail(e.status ? e.message : "No se pudo procesar la foto. Prueba JPG, PNG o WebP de hasta 25 MB.");
    } finally {
      setSaving(false);
      setBusy("");
    }
  }
  return (
    <>
      <label className="block text-sm">
        Colores disponibles
        <input
          className="field mt-1"
          value={form.colors}
          onChange={(e) => setForm({ ...form, colors: e.target.value })}
          placeholder="Negro, Rojo, Arcoíris"
        />
        <span className="text-slate-400 text-xs">
          Sepáralos con comas. Déjalo vacío para vender sin selector.
        </span>
      </label>
      <div className="grid grid-cols-2 gap-3">
        {["imageUrl", "foto2", "foto3", "foto4"].map((key, i) => (
          <div key={key} className="rounded-xl p-2 bg-slate-800 min-w-0">
            <b className="text-xs">{i ? "Foto " + (i + 1) : "Principal"}</b>
            {form[key] && (
              <img
                className="my-2 rounded-lg w-full h-24 object-contain"
                alt={"Foto " + (i + 1)}
                src={form[key]}
              />
            )}
            <label className="block cursor-pointer my-2 py-2 text-center bg-violet-700 rounded-lg text-xs font-bold">
              {busy === key ? "Subiendo…" : "Subir foto"}
              <input
                type="file"
                aria-label={"Subir foto " + (i + 1)}
                accept="image/*"
                className="sr-only"
                disabled={saving}
                onChange={(event) => upload(event, key)}
              />
            </label>
            <input
              className="text-xs w-full bg-slate-950 p-2 rounded-lg"
              aria-label={"URL de foto " + (i + 1)}
              disabled={saving}
              placeholder="O pega un enlace"
              value={form[key]}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            />
            {form[key] && (
              <button
                disabled={saving}
                className="text-xs text-rose-300 py-2"
                onClick={() => setForm({ ...form, [key]: "" })}
              >
                Quitar
              </button>
            )}
          </div>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-amber-300">
          {error}
        </p>
      )}
    </>
  );
}
