export default function FeedStatus({ feed, label }) {
  if (feed.status === "ready") return null;
  if (feed.status === "loading")
    return (
      <p role="status" className="p-4 text-center">
        Cargando {label}…
      </p>
    );
  return (
    <div role="alert" className="p-4 text-center text-amber-300">
      <p>No se pudo actualizar {label}. Revisa tu conexión.</p>
      <button
        className="mt-2 rounded-xl bg-violet-600 px-4 py-2 font-bold text-white"
        onClick={feed.retry}
      >
        Reintentar
      </button>
    </div>
  );
}
