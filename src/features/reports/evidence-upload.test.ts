import { expect, test } from "bun:test";
import { startUploadBatch, uploadEvidence, type UploadState } from "./evidence-upload";
import type { UploadTarget } from "./actions";

test("multipart memakai slice, tiga pekerja, retry terbatas, lanjut hanya bagian yang belum tersimpan", async () => {
  const blob = new Blob(["abcdefghijklmn"], { type: "video/mp4" });
  const state: UploadState = { blob };
  const target: UploadTarget = { uploadId: "uji", mode: "MULTIPART", partSize: 4, parts: [1, 2, 3, 4].map((partNumber) => ({ partNumber, url: `https://store.example/${partNumber}` })) };
  const saved = new Set<number>(); const attempts: number[] = []; let broken = true; let active = 0; let peak = 0; let starts = 0; let completes = 0; let resumes = 0;
  const adapter = {
    start: async () => { starts++; return target; },
    parts: async () => { resumes++; return target.parts.filter((part) => !saved.has(part.partNumber)); },
    complete: async () => { completes++; expect(saved.size).toBe(4); },
    wait: async () => {},
    put: async (url: string, chunk: Blob, headers: Record<string, string>, progress: (bytes: number) => void) => {
      const number = Number(url.split("/").at(-1)); attempts.push(number); active++; peak = Math.max(peak, active);
      expect(chunk.size).toBe(number === 4 ? 2 : 4); expect(headers).toEqual({});
      progress(1); await new Promise((resolve) => setTimeout(resolve, 1)); active--;
      if (number === 2 && broken) throw new Error("koneksi putus");
      saved.add(number); progress(chunk.size);
    },
  };
  const progress: number[] = [];
  await expect(uploadEvidence(state, adapter, ({ percent }) => progress.push(percent))).rejects.toThrow("koneksi putus");
  expect(attempts.filter((part) => part === 2).length).toBe(3); expect(peak).toBeLessThanOrEqual(3); expect(peak).toBeGreaterThan(1);
  const already = [...saved]; broken = false;
  const before = attempts.length;
  expect(await uploadEvidence(state, adapter, ({ percent }) => progress.push(percent))).toBe("uji");
  expect(attempts.slice(before).every((part) => !already.includes(part))).toBe(true);
  expect(starts).toBe(1); expect(resumes).toBe(1); expect(completes).toBe(1); expect(state.done).toBe(true); expect(progress.at(-1)).toBe(100);
  expect(progress.every((percent) => percent >= 0 && percent <= 100)).toBe(true);
});
test("complete bisa dilanjutkan lagi, bagian kosong tidak mengunggah dari awal", async () => {
  const state: UploadState = { blob: new Blob(["1234"]), target: { uploadId: "uji", mode: "MULTIPART", partSize: 4, parts: [] } };
  let puts = 0;
  const adapter = { start: async () => { throw Error("tidak boleh"); }, parts: async () => [], complete: async () => {}, put: async () => { puts++; } };
  expect(await uploadEvidence(state, adapter, () => {})).toBe("uji"); expect(puts).toBe(0);
});
test("SINGLE mengirim payload final dan header, sukses tidak diunggah ulang", async () => {
  const state: UploadState = { blob: new Blob(["foto"], { type: "image/webp" }) }; let puts = 0;
  const adapter = { start: async (): Promise<UploadTarget> => ({ mode: "SINGLE", uploadId: "foto", url: "https://store.example/foto", method: "PUT", headers: { "content-type": "image/webp" } }),
    parts: async () => [], complete: async () => {}, put: async (_url: string, blob: Blob, headers: Record<string, string>) => { puts++; expect(blob).toBe(state.blob); expect(headers["content-type"]).toBe("image/webp"); } };
  expect(await uploadEvidence(state, adapter, () => {})).toBe("foto");
  await uploadEvidence(state, adapter, () => {}); expect(puts).toBe(1);
});
test("nomor bagian ganda atau di luar ukuran berkas ditolak sebelum PUT", async () => {
  for (const parts of [[{ partNumber: 2, url: "x" }], [{ partNumber: 1, url: "x" }, { partNumber: 1, url: "y" }]]) {
    const state: UploadState = { blob: new Blob(["1234"]) };
    const adapter = { start: async (): Promise<UploadTarget> => ({ uploadId: "uji", mode: "MULTIPART", partSize: 4, parts }), parts: async () => [], complete: async () => {} };
    await expect(uploadEvidence(state, adapter, () => {})).rejects.toThrow("Daftar bagian");
  }
});

test("multi-berkas hanya memanggil startUploads sekali secara batch dan tidak meminta parts saat baru mulai", async () => {
  const items = [
    { video: false, state: { blob: new Blob(["f1"], { type: "image/webp" }) } as UploadState },
    { video: false, state: { blob: new Blob(["f2"], { type: "image/webp" }) } as UploadState },
    { video: false, state: { blob: new Blob(["f3"], { type: "image/webp" }) } as UploadState },
    { video: false, state: { blob: new Blob(["f4"], { type: "image/webp" }) } as UploadState },
    { video: true, state: { blob: new Blob(["12345678"], { type: "video/mp4" }) } as UploadState },
  ];
  const calls: { contentType: string; size: number }[][] = [];
  await startUploadBatch(items, async (files) => {
    calls.push(files);
    return files.map((file, index) => file.contentType.startsWith("video/")
      ? { uploadId: `vid-${index}`, mode: "MULTIPART", partSize: 4, parts: [{ partNumber: 1, url: "https://store.example/p1" }, { partNumber: 2, url: "https://store.example/p2" }] }
      : { uploadId: `img-${index}`, mode: "SINGLE", url: `https://store.example/img-${index}`, method: "PUT", headers: { "content-type": file.contentType } });
  });
  expect(calls.length).toBe(1);
  expect(calls[0].length).toBe(5);

  let partsCalls = 0;
  let extraStarts = 0;
  const uploaded: string[] = [];
  for (const item of items) {
    const id = await uploadEvidence(item.state, {
      start: async () => { extraStarts++; throw new Error("tidak boleh start per berkas"); },
      parts: async () => { partsCalls++; return []; },
      complete: async () => {},
      put: async () => {},
    }, () => {});
    uploaded.push(id);
  }
  expect(extraStarts).toBe(0);
  expect(partsCalls).toBe(0);
  expect(uploaded).toEqual(["img-0", "img-1", "img-2", "img-3", "vid-4"]);

  // Memanggil batch lagi saat semua sudah selesai tidak memicu startUploads tambahan.
  await startUploadBatch(items, async (files) => { calls.push(files); return []; });
  expect(calls.length).toBe(1);
});
