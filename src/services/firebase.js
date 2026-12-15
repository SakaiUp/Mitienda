import { initializeApp } from "firebase/app";
import { getFirestore, collection, onSnapshot, doc } from "firebase/firestore";
import { firebaseConfig, defaults } from "./config";
import { mergeProducts } from "../utils/shop";
import { api } from "./api";

const db = getFirestore(initializeApp(firebaseConfig));

// Los cambios del panel tienen prioridad. Los productos originales siguen en Firestore.
let inflight;
function overrides() {
  if (import.meta.env.DEV && import.meta.env.VITE_LOCAL_API !== "true")
    return Promise.resolve({ external: true });
  if (!inflight)
    inflight = api("catalog").finally(() => {
      inflight = null;
    });
  return inflight;
}
function watch(ref, combine, next, fail) {
  let snapshot,
    edits,
    disposed = false;
  const publish = () => {
    if (!disposed && snapshot && edits)
      next(combine(snapshot, edits), snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites);
  };
  async function reload() {
    if (document.hidden && edits) return;
    try {
      edits = await overrides();
      publish();
    } catch {
      edits = null;
      if (!disposed) fail();
    }
  }
  reload();
  const timer = setInterval(reload, 60000);
  window.addEventListener("focus", reload);
  window.addEventListener("catalog-change", reload);
  const stop = onSnapshot(
    ref,
    { includeMetadataChanges: true },
    (snap) => {
      snapshot = snap;
      publish();
    },
    () => {
      snapshot = null;
      fail();
    },
  );
  return () => {
    disposed = true;
    stop();
    clearInterval(timer);
    window.removeEventListener("focus", reload);
    window.removeEventListener("catalog-change", reload);
  };
}
export function watchProducts(next, fail) {
  return watch(
    collection(db, "productos"),
    (snap, edits) =>
      mergeProducts(
        snap.docs.map((d) => ({ ...d.data(), id: d.id })),
        edits.products,
      ),
    next,
    fail,
  );
}
export function watchSocial(next, fail) {
  return watch(
    doc(db, "config", "redes"),
    (snap, edits) => ({
      ...(edits.social ?? (snap.exists() ? snap.data() : defaults)),
      external: !!edits.external,
      banners: edits.banners,
      home: edits.home,
    }),
    next,
    fail,
  );
}
