import { categoryOf } from "./deals.js";
export const titles = {
  collections: "Colecciones",
  featured: "Destacados",
  videos: "Así lo hacemos",
  reviews: "Reseñas",
  quote: "Cotizaciones",
};
export const initialHome = {
  sections: Object.keys(titles).map((key) => ({ key, active: true })),
  collections: [
    {
      name: "Personalizables",
      categories: "Personalizables, Personalizable, Personalizado, Personalizados",
      art: 0,
    },
    { name: "Llaveros", categories: "Llavero, Llaveros", art: 1 },
    { name: "Figuras", categories: "Figura, Figuras", art: 2 },
    { name: "Más creaciones", categories: "Clicker, Clickers, Variados", art: 3, others: true },
  ].map((c) => ({ ...c, image: "", ids: [], active: true })),
  videos: [],
};
const norm = (s) => s.trim().toLowerCase();
export function belongs(p, group, groups) {
  const match = (c) =>
    c.ids.includes(p.id) ||
    c.categories
      .split(",")
      .map(norm)
      .includes(norm(categoryOf(p)));
  return match(group) || (group.others && !groups.some((c) => c.active && match(c)));
}
export function videoSource(url) {
  if (typeof url !== "string") return null;
  if (/^\/api\/shop\?op=video&id=[a-f0-9-]{36}\.(mp4|webm)$/.test(url)) return { src: url };
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" || u.username || u.password) return null;
    const host = u.hostname.replace(/^(www|m)\./, "");
    if (["youtu.be", "youtube.com", "youtube-nocookie.com"].includes(host)) {
      const id =
        host === "youtu.be"
          ? u.pathname.slice(1)
          : u.pathname === "/watch"
            ? u.searchParams.get("v")
            : u.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1];
      return /^[\w-]{11}$/.test(id || "")
        ? {
            embed: true,
            src: "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1",
            poster: "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg",
          }
        : null;
    }
    return /\.(mp4|webm)$/i.test(u.pathname) ? { src: u.href } : null;
  } catch {
    return null;
  }
}
