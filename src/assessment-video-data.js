import { db, focusRpc } from "./auth";
const maxSize = 10 * 1024 * 1024;
function localDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("grit-assessment-clips", 1);
    req.onupgradeneeded = () =>
      req.result.createObjectStore("clips", { keyPath: "key" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function localRequest(mode, fn) {
  const database = await localDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction("clips", mode),
      request = fn(tx.objectStore("clips"));
    let result;
    request.onsuccess = () => {
      result = request.result;
    };
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => {
      database.close();
      resolve(result);
    };
    tx.onerror = () => {
      database.close();
      reject(tx.error);
    };
  });
}
function base64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1]);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}
export async function assessmentVideo(
  op,
  target,
  assessment,
  index = null,
  blob = null,
) {
  const prefix = `${target || "Demo athlete"}:${assessment}:`;
  if (op === "save" && (!blob || blob.size < 1 || blob.size > maxSize))
    throw Error("Video must be between 1 byte and 10 MiB.");
  const mime = blob?.type?.split(";")[0] || "video/webm";
  if (
    op === "save" &&
    !["video/webm", "video/mp4", "video/quicktime"].includes(mime)
  )
    throw Error("Unsupported video format.");
  if (db) {
    const args = { op, target, assessment, test_index: index };
    if (op === "save") {
      args.mime = mime;
      args.data = await base64(blob);
    }
    const result = await focusRpc("grit_assessment_video", args);
    if (op === "load") {
      const bytes = Uint8Array.from(atob(result.data), (c) => c.charCodeAt(0));
      return new Blob([bytes], { type: result.mime });
    }
    return result;
  }
  if (op === "save")
    return localRequest("readwrite", (s) =>
      s.put({
        key: prefix + index,
        index,
        mime,
        blob,
        created: new Date().toISOString(),
      }),
    );
  if (op === "load") {
    const row = await localRequest("readonly", (s) => s.get(prefix + index));
    if (!row) throw Error("Video unavailable");
    return row.blob;
  }
  if (op === "delete")
    return localRequest("readwrite", (s) => s.delete(prefix + index));
  if (op === "list")
    return (await localRequest("readonly", (s) => s.getAll()))
      .filter((x) => x.key.startsWith(prefix))
      .map(({ index, mime, created }) => ({ index, mime, created }));
  throw Error("Invalid operation");
}
