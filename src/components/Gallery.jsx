import { useEffect, useRef, useState } from "react";
import { X, ZoomIn, ZoomOut, ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
const initial = { x: 0, y: 0, z: 1 };
const distance = ([a, b]) => Math.hypot(a.x - b.x, a.y - b.y);
const point = (e) => ({ x: e.clientX, y: e.clientY });
function clamp(x, y, z) {
  const edge = (n, d) => Math.max(-d, Math.min(d, n));
  const zoom = Math.min(5, Math.max(1, z));
  return {
    z: zoom,
    x: edge(x, (innerWidth * (zoom - 1)) / 2),
    y: edge(y, (innerHeight * (zoom - 1)) / 2),
  };
}
export default function Gallery({ fotos, index, select, name }) {
  const dialog = useRef(null),
    picture = useRef(null),
    touch = useRef(null);
  const pointers = useRef(new Map()),
    gesture = useRef({}),
    tap = useRef(0);
  const [frame, move] = useState(initial);
  const src = fotos[index] || fotos[0];
  const many = fotos.length > 1;
  const step = (n) => {
    move(initial);
    tap.current = 0;
    select((index + n + fotos.length) % fotos.length);
  };
  useEffect(() => {
    const el = dialog.current;
    const wheel = (e) => {
      e.preventDefault();
      move((f) => clamp(f.x, f.y, f.z - e.deltaY * 0.003));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);
  function down(e) {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, point(e));
    const pair = [...pointers.current.values()];
    gesture.current = { ...point(e), frame, dist: pair.length > 1 ? distance(pair) || 1 : 0 };
  }
  function drag(e) {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, point(e));
    const g = gesture.current,
      f = g.frame;
    if (pointers.current.size >= 2 && g.dist)
      move(clamp(f.x, f.y, (f.z * distance([...pointers.current.values()])) / g.dist));
    else if (!g.dist && f.z > 1) move(clamp(f.x + e.clientX - g.x, f.y + e.clientY - g.y, f.z));
  }
  function up(e) {
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (g.dist || e.type === "pointercancel") return;
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    if (Math.hypot(dx, dy) < 10) {
      const now = Date.now();
      if (now - tap.current < 320) {
        move(frame.z > 1 ? initial : clamp(innerWidth / 2 - e.clientX, innerHeight / 2 - e.clientY, 2));
        tap.current = 0;
      } else tap.current = now;
    } else if (frame.z === 1 && many && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy))
      step(dx > 0 ? -1 : 1);
  }
  return (
    <>
      <button
        className="enlarge"
        aria-label="Ampliar foto"
        onClick={() => dialog.current.showModal()}
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - touch.current;
          if (many && Math.abs(dx) > 45) step(dx > 0 ? -1 : 1);
        }}
        onMouseMove={(e) => {
          const el = picture.current;
          const box = e.currentTarget.getBoundingClientRect();
          el.style.transformOrigin =
            ((e.clientX - box.left) / box.width) * 100 +
            "% " +
            ((e.clientY - box.top) / box.height) * 100 +
            "%";
        }}
      >
        <img ref={picture} src={src} alt={name} />
        <Maximize2 />
      </button>
      <dialog
        ref={dialog}
        className="gallery"
        aria-label="Galería de fotos"
        onClose={() => {
          move(initial);
          pointers.current.clear();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
          if (["+", "-"].includes(e.key))
            move(clamp(frame.x, frame.y, frame.z + (e.key === "+" ? 0.5 : -0.5)));
        }}
      >
        <div
          className="canvas"
          onPointerDown={down}
          onPointerMove={drag}
          onPointerUp={up}
          onPointerCancel={up}
        >
          <img
            src={src}
            draggable={false}
            alt={name}
            style={{
              transform: "translate(" + frame.x + "px," + frame.y + "px) scale(" + frame.z + ")",
            }}
          />
        </div>
        <button aria-label="Cerrar galería" className="dismiss" onClick={() => dialog.current.close()}>
          <X />
        </button>
        <div className="tools">
          {many && (
            <button aria-label="Foto anterior" onClick={() => step(-1)}>
              <ChevronLeft />
            </button>
          )}
          <button
            aria-label="Alejar"
            disabled={frame.z <= 1}
            onClick={() => move(clamp(frame.x, frame.y, frame.z - 0.5))}
          >
            <ZoomOut />
          </button>
          <button aria-label="Restablecer zoom" onClick={() => move(initial)}>
            {Math.round(frame.z * 100)}%
          </button>
          <button
            aria-label="Acercar"
            disabled={frame.z >= 5}
            onClick={() => move(clamp(frame.x, frame.y, frame.z + 0.5))}
          >
            <ZoomIn />
          </button>
          {many && (
            <button aria-label="Foto siguiente" onClick={() => step(1)}>
              <ChevronRight />
            </button>
          )}
        </div>
        <span className="counter" aria-live="polite">
          {index + 1} / {fotos.length}
        </span>
      </dialog>
    </>
  );
}
