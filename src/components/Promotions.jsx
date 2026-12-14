import { useState, useEffect, useRef } from "react";
export default function Promotions({ totals }) {
  const { descuento25, descuento15, envioGratis } = totals;
  const level = descuento25 ? 25 : descuento15 ? 15 : envioGratis ? 1 : 0;
  const previous = useRef(level);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const before = previous.current;
    previous.current = level;
    const start = setTimeout(() => setActive(level > before ? level : 0), 0);
    const stop = setTimeout(() => setActive(0), 3500);
    return () => {
      clearTimeout(start);
      clearTimeout(stop);
    };
  }, [level]);
  const animEnvio = active === 1 && level === 1;
  const animDescuento15 = active === 15 && descuento15;
  const animDescuento25 = active === 25 && descuento25;

  return (
    <>
      {/* Animación camión - envío gratis */}
      {animEnvio && (
        <div className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" />
          <div className="relative z-10 text-center" style={{ animation: "popIn 0.4s ease" }}>
            <div className="text-8xl mb-2" style={{ animation: "truckAnim 2.5s ease forwards" }}>
              🚚
            </div>
            <div
              className="bg-emerald-500 text-white font-black text-xl px-8 py-4 rounded-2xl shadow-2xl"
              style={{ animation: "slideUp 0.5s ease 0.3s both" }}
            >
              <p>¡Envío gratis desbloqueado!</p>
              <p className="text-sm font-bold opacity-80 mt-1">🎊 ¡Felicidades!</p>
            </div>
          </div>
        </div>
      )}

      {/* Animación estrellas - 15% descuento */}
      {animDescuento15 && (
        <div className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" />
          {[...Array(15)].map((_, i) => (
            <div
              key={i}
              className="absolute text-xl"
              style={{
                left: `${(i * 37) % 100}%`,
                top: `-20px`,
                animation: `confetiFall ${1.5 + ((i * 13) % 10) / 10}s ease ${(((i * 13) % 10) / 10) * 0.4}s forwards`,
              }}
            >
              ⭐
            </div>
          ))}
          <div className="relative z-10 text-center" style={{ animation: "popIn 0.4s ease" }}>
            <div className="text-8xl mb-2" style={{ animation: "bounce 0.6s ease infinite alternate" }}>
              🎉
            </div>
            <div
              className="bg-amber-500 text-white font-black text-xl px-8 py-4 rounded-2xl shadow-2xl"
              style={{ animation: "slideUp 0.5s ease 0.3s both" }}
            >
              <p>¡15% en productos de hasta Q35!</p>
              <p className="text-sm font-bold opacity-80 mt-1">🚚 + Envío gratis incluido</p>
            </div>
          </div>
        </div>
      )}

      {/* Animación confeti - 25% descuento */}
      {animDescuento25 && (
        <div className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" />
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className="absolute w-3 h-3 rounded-sm"
              style={{
                left: `${(i * 37) % 100}%`,
                top: `-10px`,
                background: ["#f43f5e", "#7c3aed", "#f59e0b", "#06b6d4", "#10b981", "#d946ef"][i % 6],
                animation: `confetiFall ${1.5 + ((i * 13) % 10) / 10}s ease ${(((i * 13) % 10) / 10) * 0.5}s forwards`,
                transform: `rotate(${i * 47}deg)`,
              }}
            />
          ))}
          <div className="relative z-10 text-center" style={{ animation: "popIn 0.4s ease" }}>
            <div className="text-8xl mb-2" style={{ animation: "bounce 0.6s ease infinite alternate" }}>
              🎊
            </div>
            <div
              className="bg-violet-600 text-white font-black text-xl px-8 py-4 rounded-2xl shadow-2xl"
              style={{ animation: "slideUp 0.5s ease 0.3s both" }}
            >
              <p>¡25% en productos de hasta Q35!</p>
              <p className="text-sm font-bold opacity-80 mt-1">🎉 ¡El mejor precio!</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
