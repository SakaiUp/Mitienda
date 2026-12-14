import { useState, useEffect, useRef } from "react";
import { ChevronRight, ChevronLeft, Pause, Play, PackageOpen, BadgePercent } from "lucide-react";
import { activeNow, defaults } from "../utils/deals";
export default function Hero({ redes, show }) {
  const [index, go] = useState(0);
  const [pause, stop] = useState(
    () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches,
  );
  const [hover, over] = useState(false);
  const start = useRef(0);
  const source = redes.banners ?? defaults;
  const slides = source.filter((b) => activeNow(b));
  const count = slides.length;
  const current = index % count;
  const b = slides[current];
  useEffect(() => {
    if (count <= 1 || pause || hover) return;
    const timer = setTimeout(() => go((index + 1) % count), 5000);
    return () => clearTimeout(timer);
  }, [index, hover, pause, count]);
  if (!b) return null;
  function step(n) {
    go((current + n + count) % count);
  }
  const Icon = b.theme === "shipping" ? PackageOpen : BadgePercent;
  return (
    <section
      aria-label="Promociones"
      aria-roledescription="carrusel"
      className={"billboard " + (b.image ? "photo-art" : b.theme || "")}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") over(true);
      }}
      onPointerLeave={() => over(false)}
      onTouchStart={(e) => {
        start.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        const delta = e.changedTouches[0].clientX - start.current;
        if (Math.abs(delta) > 48) step(delta > 0 ? -1 : 1);
      }}
    >
      <div key={current} className="slide">
        {b.image ? (
          <img
            className={"hero-image " + (b.image === "/urban-bones.webp" ? "bones" : "")}
            alt=""
            src={b.image}
            fetchPriority="high"
          />
        ) : (
          <div className="hero-icon">
            <Icon strokeWidth={1.3} />
          </div>
        )}
        <div className="hero-body">
          <h1 className={b.title.length > 22 ? "long" : ""}>{b.title}</h1>
          {b.subtitle && <p>{b.subtitle}</p>}
          <button className="gradient" onClick={() => show(b.target)}>
            {b.cta || "Ver productos"} <ChevronRight size={20} />
          </button>
        </div>
      </div>
      {count > 1 && (
        <>
          <div className="dots">
            {slides.map((_, i) => (
              <button
                key={i}
                aria-label={"Banner " + (i + 1)}
                aria-pressed={i === current}
                onClick={() => go(i)}
              >
                <i />
              </button>
            ))}
          </div>
          <div className="hero-controls">
            <button aria-label="Anterior" onClick={() => step(-1)}>
              <ChevronLeft />
            </button>
            <button aria-label={pause ? "Reanudar" : "Pausar"} onClick={() => stop(!pause)}>
              {pause ? <Play /> : <Pause />}
            </button>
            <button aria-label="Siguiente" onClick={() => step(1)}>
              <ChevronRight />
            </button>
          </div>
        </>
      )}
    </section>
  );
}
