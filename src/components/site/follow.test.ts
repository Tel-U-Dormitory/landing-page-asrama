import { describe, expect, test } from "bun:test";
import { approach } from "./follow";

const run = (hz: number, ms: number) => {
  let value = 0;
  for (let i = 0; i < Math.round((ms * hz) / 1000); i++) value = approach(value, 1, 1000 / hz, 110);
  return value;
};

describe("approach", () => {
  test("rasa gerak sama di layar 60 Hz dan 120 Hz", () => {
    expect(run(120, 200)).toBeCloseTo(run(60, 200), 5);
  });
  test("mendekat tanpa melewati target lalu berhenti tepat di sana", () => {
    expect(run(60, 100)).toBeGreaterThan(0.5);
    expect(run(60, 100)).toBeLessThan(1);
    expect(run(60, 1500)).toBe(1);
  });
});
