import { describe, expect, it } from "bun:test";
import { splitPhotos } from "./model";

const photo = (name: string) => ({ url: `https://media.example/${name}.jpg`, alt: name, width: 1200, height: 800 });
const urls = (images: readonly { url: string }[]) => images.map((image) => image.url);

describe("splitPhotos", () => {
  it("returns nothing without photos", () => {
    expect(splitPhotos({})).toEqual({ hero: undefined, others: [] });
  });
  it("does not repeat a single photo in the gallery", () => {
    expect(splitPhotos({ thumbnail: photo("a"), gallery: [photo("a")] })).toEqual({ hero: photo("a"), others: [] });
    expect(splitPhotos({ thumbnail: photo("a") }).others).toEqual([]);
    expect(splitPhotos({ gallery: [photo("a")] })).toEqual({ hero: photo("a"), others: [] });
  });
  it("keeps the other photos once and in order", () => {
    const { hero, others } = splitPhotos({ thumbnail: photo("b"), gallery: [photo("a"), photo("b"), photo("c"), photo("a")] });
    expect(hero).toEqual(photo("b"));
    expect(urls(others)).toEqual(urls([photo("a"), photo("c")]));
  });
});
