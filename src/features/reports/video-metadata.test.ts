import { expect, test } from "bun:test";
import { sanitizeVideo } from "./video-metadata";
const ascii = (text: string) => Uint8Array.from([...text].map((char) => char.charCodeAt(0)));
function box(type: string, ...payload: Uint8Array[]) {
  const size = 8 + payload.reduce((sum, part) => sum + part.length, 0);
  const bytes = new Uint8Array(size); new DataView(bytes.buffer).setUint32(0, size); bytes.set(ascii(type), 4);
  let at = 8; for (const part of payload) { bytes.set(part, at); at += part.length; } return bytes;
}
function movie(seconds = 300, version = 0) {
  const payload = new Uint8Array(version ? 32 : 20); const view = new DataView(payload.buffer); view.setUint8(0, version);
  view.setUint32(version ? 20 : 12, 1000);
  if (version) view.setBigUint64(24, BigInt(seconds * 1000)); else view.setUint32(16, seconds * 1000);
  return box("moov", box("mvhd", payload), box("udta", box("©xyz", ascii("lokasi-rekaan"))),
    box("trak", box("meta", ascii("com.apple.quicktime.location")), box("©mod", ascii("perangkat-rekaan")), box("mdia", box("free", ascii("tetap")))));
}
const media = box("mdat", new Uint8Array([10, 20, 30, 40]));
for (const front of [true, false]) for (const version of [0, 1]) {
  test(`metadata dinonaktifkan dengan ukuran/offset tetap, moov ${front ? "depan" : "belakang"}, mvhd v${version}`, async () => {
    const data = [box("ftyp", ascii("isom0000")), ...(front ? [movie(300, version), media] : [media, movie(300, version)])];
    const source = new Blob(data, { type: "video/quicktime" });
    // Memastikan parser tidak meminta arrayBuffer seluruh berkas.
    source.arrayBuffer = async () => { throw new Error("seluruh berkas dibaca"); };
    const cleaned = await sanitizeVideo(source);
    expect(cleaned.size).toBe(source.size); expect(cleaned.type).toBe(source.type);
    const bytes = new Uint8Array(await cleaned.arrayBuffer());
    const original = new Uint8Array(await new Blob(data).arrayBuffer());
    const text = String.fromCharCode(...bytes);
    expect(text).not.toContain("udta"); expect(text).not.toContain("meta"); expect(text).not.toContain("©mod");
    expect(text).not.toContain("©xyz"); expect(text).not.toContain("lokasi-rekaan");
    expect(text).not.toContain("com.apple.quicktime.location"); expect(text).not.toContain("perangkat-rekaan");
    expect(text).toContain("mdat"); expect(text).toContain("tetap");
    // Offset dan isi mdat tetap persis sama.
    const mdatOffset = String.fromCharCode(...original).indexOf("mdat");
    expect(text.indexOf("mdat")).toBe(mdatOffset);
    expect(bytes.slice(mdatOffset, mdatOffset + media.length - 4)).toEqual(original.slice(mdatOffset, mdatOffset + media.length - 4));
  });
}
test("payload kotak privat (GPS, ©xyz, loci, com.apple.quicktime.location) benar-benar dinolkan dan offset mdat tetap", async () => {
  const gps = "+37.7749-122.4194/";
  const extendedUdta = (() => {
    const inner = box("loci", ascii(`loc ${gps}`));
    const out = new Uint8Array(16 + inner.length);
    const view = new DataView(out.buffer);
    view.setUint32(0, 1); out.set(ascii("udta"), 4); view.setBigUint64(8, BigInt(out.length)); out.set(inner, 16);
    return out;
  })();
  const mvhdPayload = new Uint8Array(20);
  new DataView(mvhdPayload.buffer).setUint32(12, 1000);
  new DataView(mvhdPayload.buffer).setUint32(16, 15_000);
  const moov = box(
    "moov",
    box("mvhd", mvhdPayload),
    box("udta", box("©xyz", ascii(gps))),
    box("meta", ascii(`com.apple.quicktime.location=${gps}`)),
    box("trak", extendedUdta, box("©xyz", ascii(gps)), box("loci", ascii(gps))),
  );
  const data = [box("ftyp", ascii("isom0000")), moov, media];
  const source = new Blob(data, { type: "video/mp4" });
  source.arrayBuffer = async () => { throw new Error("seluruh berkas dibaca"); };

  const cleaned = await sanitizeVideo(source);
  expect(cleaned.size).toBe(source.size);
  const bytes = new Uint8Array(await cleaned.arrayBuffer());
  const original = new Uint8Array(await new Blob(data).arrayBuffer());
  const latin1 = String.fromCharCode(...bytes);
  const utf8 = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  for (const needle of [gps, "©xyz", "loci", "com.apple.quicktime.location", "udta", "meta"]) {
    expect(latin1).not.toContain(needle);
    expect(utf8).not.toContain(needle);
  }
  const mdatOffset = String.fromCharCode(...original).indexOf("mdat");
  expect(latin1.indexOf("mdat")).toBe(mdatOffset);
  expect(bytes.slice(mdatOffset - 4)).toEqual(original.slice(mdatOffset - 4));
});
test("durasi lewat 5 menit ditolak, nol/rusak ditolak", async () => {
  for (const seconds of [301, 0]) await expect(sanitizeVideo(new Blob([movie(seconds), media]))).rejects.toThrow();
});
test("kotak terpotong, ukuran melampaui berkas, tanpa moov, moov ganda ditolak", async () => {
  const oversize = box("moov"); new DataView(oversize.buffer).setUint32(0, 9999);
  for (const source of [new Blob([new Uint8Array(7)]), new Blob([oversize]), new Blob([media]), new Blob([movie(), movie(), media]), new Blob([movie(), media, new Uint8Array(2)])]) {
    await expect(sanitizeVideo(source)).rejects.toThrow("Struktur video");
  }
});
test("header extended size dan mdat size nol diterima tanpa menggeser offset", async () => {
  const extended = new Uint8Array(16); const view = new DataView(extended.buffer); view.setUint32(0, 1); extended.set(ascii("free"), 4); view.setBigUint64(8, BigInt(16));
  const tail = media.slice(); new DataView(tail.buffer).setUint32(0, 0);
  const source = new Blob([extended, movie(), tail]);
  expect((await sanitizeVideo(source)).size).toBe(source.size);
});
