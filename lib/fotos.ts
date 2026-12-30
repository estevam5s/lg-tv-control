/** Capturas guardadas no próprio navegador (IndexedDB). Nada vai para servidor nenhum. */
export type Foto = { id: number; app?: string; blob: Blob };
export const LIMITE = 80;

const abre = () => new Promise<IDBDatabase>((ok, erro) => {
  const r = indexedDB.open("lgtv-capturas", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("fotos", { keyPath: "id" });
  r.onsuccess = () => ok(r.result);
  r.onerror = () => erro(new Error("Este navegador não deixa guardar as fotos"));
});
async function com<T>(modo: IDBTransactionMode, faz: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await abre();
  try {
    return await new Promise<T>((ok, erro) => {
      const r = faz(db.transaction("fotos", modo).objectStore("fotos"));
      r.onsuccess = () => ok(r.result);
      r.onerror = () => erro(new Error("Não deu para guardar. O espaço do navegador pode ter acabado."));
    });
  } finally { db.close(); }
}
export const lerFotos = async () => (await com<Foto[]>("readonly", (s) => s.getAll())).reverse();
export const apagarFoto = (id: number) => com("readwrite", (s) => s.delete(id));
export const apagarTodas = () => com("readwrite", (s) => s.clear());
/** Guarda e descarta as mais antigas acima do limite. */
export async function guardarFoto(f: Foto) {
  await com("readwrite", (s) => s.put(f));
  const ids = await com<IDBValidKey[]>("readonly", (s) => s.getAllKeys());
  for (const id of ids.slice(0, Math.max(0, ids.length - LIMITE))) await apagarFoto(id as number);
}
