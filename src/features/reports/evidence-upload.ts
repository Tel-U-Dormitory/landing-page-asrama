import type { UploadTarget, UploadPart } from "./actions";
export type UploadState = { blob: Blob; target?: UploadTarget; done?: boolean; fresh?: boolean };
export type UploadProgress = { percent: number; phase: "uploading" | "checking" | "done" };
type Adapter = {
  start(blob: Blob): Promise<UploadTarget>;
  parts(id: string): Promise<UploadPart[]>;
  complete(id: string): Promise<void>;
  put?: typeof putBlob;
  wait?: (ms: number) => Promise<void>;
};
const failed = () => new Error("Koneksi terputus saat mengunggah. Periksa koneksi, lalu tekan Lanjutkan unggahan.");

export async function startUploadBatch(
  items: readonly { video: boolean; state: UploadState }[],
  start: (files: { contentType: string; size: number }[]) => Promise<UploadTarget[]>,
) {
  const pending = items.filter((item) => !item.state.done && !item.state.target);
  if (!pending.length) return;
  const targets = await start(pending.map(({ state }) => ({ contentType: state.blob.type, size: state.blob.size })));
  if (targets.length !== pending.length) throw new Error("Sesi unggah tidak sesuai. Coba lagi nanti.");
  pending.forEach((item, index) => {
    const target = targets[index];
    if (!target || (item.video ? target.mode !== "MULTIPART" : target.mode !== "SINGLE")) {
      throw new Error("Sesi unggah tidak sesuai. Coba lagi nanti.");
    }
    item.state.target = target;
    item.state.fresh = true;
  });
}

// XHR hanya menerima potongan Blob, dengan progres byte. Tidak memakai arrayBuffer video.
export function putBlob(url: string, blob: Blob, headers: Record<string, string>, progress: (loaded: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    let settled = false;
    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      if (error) reject(error); else resolve();
    };
    xhr.open("PUT", url); xhr.timeout = 120_000;
    Object.entries(headers).forEach(([key, value]) => xhr.setRequestHeader(key, value));
    xhr.upload.onprogress = (event) => progress(Math.min(event.loaded, blob.size));
    xhr.onload = () => {
      // SINGLE memakai if-none-match: kiriman ulang sesudah jawaban hilang bisa mendapat 412.
      if (xhr.status >= 200 && xhr.status < 300 || xhr.status === 412 && headers["if-none-match"] === "*") { progress(blob.size); finish(); }
      else finish(failed());
    };
    xhr.onerror = xhr.ontimeout = () => finish(failed());
    xhr.onabort = () => finish(new Error("Unggahan dibatalkan."));
    xhr.send(blob);
  });
}

// State hanya tinggal di memori tab. Saat lanjut, daftar bagian dari server adalah sumber kebenaran.
export async function uploadEvidence(state: UploadState, adapter: Adapter, update: (progress: UploadProgress) => void) {
  if (state.done && state.target) return state.target.uploadId;
  const put = adapter.put ?? putBlob;
  const wait = adapter.wait ?? ((ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const resumed = Boolean(state.target) && !state.fresh;
  state.target ??= await adapter.start(state.blob);
  state.fresh = false;
  const target = state.target;
  if (!target?.uploadId) throw new Error("Sesi unggah tidak bisa dibaca. Coba lagi nanti.");
  const loaded = new Map<number, number>();
  let confirmed = 0;
  const show = () => update({ percent: Math.min(99, Math.floor((confirmed + [...loaded.values()].reduce((a, b) => a + b, 0)) / state.blob.size * 100)), phase: "uploading" });
  async function send(number: number, url: string, blob: Blob, headers: Record<string, string>) {
    for (let attempt = 0; ; attempt++) {
      try {
        await put(url, blob, headers, (bytes) => { loaded.set(number, bytes); show(); });
        loaded.delete(number); confirmed += blob.size; show(); return;
      } catch (error) {
        loaded.delete(number); show();
        if (attempt >= 2) throw error;
        await wait(500 * (attempt + 1));
      }
    }
  }
  if (target.mode === "SINGLE") {
    await send(1, target.url, state.blob, target.headers);
  } else if (target.mode === "MULTIPART") {
    const size = target.partSize;
    if (!Number.isSafeInteger(size) || size <= 0) throw new Error("Ukuran bagian unggahan tidak sah.");
    const total = Math.ceil(state.blob.size / size);
    const pending = resumed ? await adapter.parts(target.uploadId) : target.parts;
    if (!Array.isArray(pending) || new Set(pending.map((part) => part.partNumber)).size !== pending.length
      || pending.some((part) => !Number.isInteger(part.partNumber) || part.partNumber < 1 || part.partNumber > total || typeof part.url !== "string")) {
      throw new Error("Daftar bagian unggahan tidak bisa dibaca. Coba lagi nanti.");
    }
    const remainingBytes = pending.reduce((sum, part) => sum + Math.min(size, state.blob.size - (part.partNumber - 1) * size), 0);
    confirmed = state.blob.size - remainingBytes; show();
    let index = 0;
    let failure: unknown;
    async function worker() {
      while (!failure && index < pending.length) {
        const part = pending[index++];
        const start = (part.partNumber - 1) * size;
        try { await send(part.partNumber, part.url, state.blob.slice(start, Math.min(start + size, state.blob.size)), {}); }
        catch (error) { failure = error; }
      }
    }
    // Tunggu semua pekerja berhenti agar bagian yang sempat selesai tetap tercatat di server.
    await Promise.all(Array.from({ length: Math.min(3, pending.length) }, worker));
    if (failure) throw failure;
    update({ percent: 99, phase: "checking" });
    await adapter.complete(target.uploadId);
  } else throw new Error("Mode unggahan tidak dikenali. Coba lagi nanti.");
  state.done = true; update({ percent: 100, phase: "done" });
  return target.uploadId;
}
