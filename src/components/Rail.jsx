import { useRef, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

export default function Rail({ title, short, kind, children, action }) {
  const row = useRef(null);
  const [edges, set] = useState({ left: false, right: false });
  useEffect(() => {
    const el = row.current;
    if (!el || !window.ResizeObserver) return;
    const measure = () =>
      set({ left: el.scrollLeft > 2, right: el.scrollWidth - el.scrollLeft > el.clientWidth + 2 });
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.addEventListener("scroll", measure);
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, [children?.length]);
  function slide(dir) {
    const el = row.current;
    const step = el.children[1]?.offsetLeft - el.children[0]?.offsetLeft;
    el.scrollBy({
      left: dir * step,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }
  return (
    <section className={"home-block " + kind} aria-label={title}>
      <div className="home-heading">
        <h2>
          {short ? (
            <>
              <span className="wide-title">{title}</span>
              <span className="mini-title">{short}</span>
            </>
          ) : (
            title
          )}
        </h2>
        {action}
        {(edges.left || edges.right) && (
          <div className="arrows">
            <button aria-label={title + " anterior"} disabled={!edges.left} onClick={() => slide(-1)}>
              <ArrowLeft size={18} />
            </button>
            <button aria-label={title + " siguiente"} disabled={!edges.right} onClick={() => slide(1)}>
              <ArrowRight size={18} />
            </button>
          </div>
        )}
      </div>
      {children?.length > 0 && (
        <div className="rail" ref={row}>
          {children}
        </div>
      )}
    </section>
  );
}
