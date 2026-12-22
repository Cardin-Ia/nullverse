let pending;
function database() {
  if (!pending)
    pending = new Promise((resolve, reject) => {
      const request = indexedDB.open("Nullverse", 1);
      request.onupgradeneeded = () =>
        request.result.createObjectStore("entries", { keyPath: "id" });
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          pending = null;
        };
        resolve(db);
      };
      request.onerror = () => reject(request.error);
    }).catch((e) => {
      pending = null;
      throw e;
    });
  return pending;
}
export async function album(action, ...args) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(
      "entries",
      action === "getAll" || action === "get" ? "readonly" : "readwrite",
    );
    const req = tx.objectStore("entries")[action](...args);
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error || Error("Write interrupted"));
  });
}
export function storageError(e) {
  return (
    "Album unavailable. " +
    (e.name === "QuotaExceededError"
      ? "Storage is full. Download your video and free space."
      : e.message || String(e))
  );
}
export async function shareFile(file, download) {
  try {
    if (navigator.canShare?.({ files: [file] }))
      await navigator.share({ files: [file] });
    else download.click();
  } catch (e) {
    if (e.name !== "AbortError") download.click();
  }
}
