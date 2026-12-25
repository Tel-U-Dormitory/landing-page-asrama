import { describe, expect, it } from "bun:test";
import { pageNumbers } from "./pagination";

describe("pageNumbers", () => {
  it("lists every page when there are only a few", () => {
    expect(pageNumbers(1, 1)).toEqual([1]);
    expect(pageNumbers(2, 2)).toEqual([1, 2]);
    expect(pageNumbers(3, 5)).toEqual([1, 2, 3, 4, 5]);
  });
  it("keeps the first, last, and nearby pages when there are many", () => {
    expect(pageNumbers(1, 15)).toEqual([1, 2, 3, 4, null, 15]);
    expect(pageNumbers(8, 15)).toEqual([1, null, 7, 8, 9, null, 15]);
    expect(pageNumbers(15, 15)).toEqual([1, null, 12, 13, 14, 15]);
  });
  it("always includes the current page, never repeats, and never hides a single page", () => {
    for (let pages = 1; pages <= 30; pages++) for (let page = 1; page <= pages; page++) {
      const list = pageNumbers(page, pages);
      const numbers = list.filter((value) => value !== null);
      expect(numbers).toContain(page);
      expect(numbers).toEqual([...new Set(numbers)].sort((a, b) => a - b));
      list.forEach((value, i) => { if (value === null) expect(list[i + 1]! - list[i - 1]!).toBeGreaterThan(2); });
      expect(list.length).toBeLessThanOrEqual(7);
    }
  });
});
