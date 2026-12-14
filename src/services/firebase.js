import { initializeApp } from "firebase/app";
import {
  getFirestore,
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  setDoc,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyC6TClpmv6b4G86L1SHYE9oeQEVm6fPaVI",
  authDomain: "b3dstudio-7e3f3.firebaseapp.com",
  projectId: "b3dstudio-7e3f3",
  storageBucket: "b3dstudio-7e3f3.firebasestorage.app",
  messagingSenderId: "887745644426",
  appId: "1:887745644426:web:fd78f9d29b6acb61c5aa73",
  measurementId: "G-JECW8V3V8L",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export function watchProducts(next, fail) {
  return onSnapshot(
    collection(db, "productos"),
    { includeMetadataChanges: true },
    (snap) => {
      next(
        snap.docs.map((d) => ({ ...d.data(), id: d.id })),
        snap.metadata.fromCache || snap.metadata.hasPendingWrites,
      );
    },
    fail,
  );
}
export function watchSocial(next, fail) {
  return onSnapshot(
    doc(db, "config", "redes"),
    { includeMetadataChanges: true },
    (snap) => {
      const defaults = {
        whatsapp: "https://wa.me/50231511875",
        facebook: "https://facebook.com",
        tiktok: "https://tiktok.com",
      };
      next(
        snap.exists() ? snap.data() : defaults,
        snap.metadata.fromCache || snap.metadata.hasPendingWrites,
      );
    },
    fail,
  );
}
export const deleteProduct = (id) => deleteDoc(doc(db, "productos", id));
export const saveSocial = (data) => setDoc(doc(db, "config", "redes"), data);
export const storeProduct = (id, data) =>
  id ? updateDoc(doc(db, "productos", id), data) : addDoc(collection(db, "productos"), data);
