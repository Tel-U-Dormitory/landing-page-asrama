// ISO BMFF / QuickTime: baca header kotak lewat Blob.slice, bukan seluruh video.
// Kotak metadata dinonaktifkan sebagai free dan payload dinolkan agar stco/co64 tetap benar.
const CONTAINERS = new Set(["moov", "trak", "mdia", "minf", "stbl", "edts", "dinf", "mvex"]);
const PRIVATE_BOXES = new Set(["udta", "meta", "©xyz", "©mak", "©mod", "©swr", "loci"]);
const ZERO_CHUNK = new Uint8Array(64 * 1024);
const INVALID = "Struktur video tidak bisa dibaca dengan aman. Pilih MP4 atau MOV lain, ya.";
export class VideoMetadataError extends Error {
  constructor(message = INVALID) { super(message); }
}

function pushZeros(pieces: BlobPart[], length: number) {
  let remaining = length;
  while (remaining > 0) {
    const take = Math.min(remaining, ZERO_CHUNK.length);
    pieces.push(take === ZERO_CHUNK.length ? ZERO_CHUNK : ZERO_CHUNK.subarray(0, take));
    remaining -= take;
  }
}

export async function sanitizeVideo(file: Blob): Promise<Blob> {
  const patches: { offset: number; payload: number; end: number }[] = [];
  let boxCount = 0;
  let movies = 0;
  let media = false;
  let duration: number | undefined;
  async function scan(start: number, end: number, parent: string, depth: number): Promise<void> {
    if (depth > 16) throw new VideoMetadataError();
    let offset = start;
    while (offset < end) {
      if (++boxCount > 20_000 || end - offset < 8) throw new VideoMetadataError();
      const header = new DataView(await file.slice(offset, Math.min(offset + 16, end)).arrayBuffer());
      let size = header.getUint32(0);
      const type = String.fromCharCode(...new Uint8Array(header.buffer, 4, 4));
      let headerSize = 8;
      if (size === 1) {
        if (header.byteLength < 16) throw new VideoMetadataError();
        const wide = header.getBigUint64(8);
        if (wide > BigInt(Number.MAX_SAFE_INTEGER)) throw new VideoMetadataError();
        size = Number(wide); headerSize = 16;
      } else if (size === 0) size = end - offset;
      if (size < headerSize || size > end - offset) throw new VideoMetadataError();
      const payload = offset + headerSize;
      if (parent === "root") {
        if (type === "moov") movies++;
        if (type === "mdat") media = true;
      }
      if (parent !== "root" && PRIVATE_BOXES.has(type)) {
        patches.push({ offset, payload, end: offset + size });
      } else if (CONTAINERS.has(type)) {
        await scan(payload, offset + size, type, depth + 1);
      } else if (type === "mvhd" && parent === "moov") {
        if (duration !== undefined) throw new VideoMetadataError();
        const view = new DataView(await file.slice(payload, Math.min(payload + 32, offset + size)).arrayBuffer());
        if (view.byteLength < 20) throw new VideoMetadataError();
        const version = view.getUint8(0);
        if (version !== 0 && version !== 1 || version === 1 && view.byteLength < 32) throw new VideoMetadataError();
        const scale = view.getUint32(version === 0 ? 12 : 20);
        const ticks = version === 0 ? view.getUint32(16) : Number(view.getBigUint64(24));
        if (!scale || !Number.isSafeInteger(ticks) || ticks <= 0) throw new VideoMetadataError();
        duration = ticks / scale;
      }
      offset += size;
    }
  }
  try { await scan(0, file.size, "root", 0); }
  catch (error) { throw error instanceof VideoMetadataError ? error : new VideoMetadataError(); }
  if (movies !== 1 || !media || duration === undefined) throw new VideoMetadataError();
  if (duration > 300) throw new VideoMetadataError("Video maksimal 5 menit. Potong videonya dulu, ya.");
  const pieces: BlobPart[] = [];
  let cursor = 0;
  for (const patch of patches.sort((a, b) => a.offset - b.offset)) {
    pieces.push(file.slice(cursor, patch.offset + 4), "free");
    if (patch.payload > patch.offset + 8) pieces.push(file.slice(patch.offset + 8, patch.payload));
    pushZeros(pieces, patch.end - patch.payload);
    cursor = patch.end;
  }
  pieces.push(file.slice(cursor));
  return new Blob(pieces, { type: file.type });
}
