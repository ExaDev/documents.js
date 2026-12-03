import { describe, expect, it } from "vitest";
import { appendAll } from "./append-all";

describe("appendAll", () => {
  it("appends every value after what the target holds, in order", () => {
    const target = [1, 2];
    appendAll(target, [3, 4, 5]);
    expect(target).toEqual([1, 2, 3, 4, 5]);
  });

  it("appends more values than a call takes arguments", () => {
    const target: number[] = [];
    appendAll(
      target,
      Array.from({ length: 300_000 }, (_, index) => index),
    );
    expect(target).toHaveLength(300_000);
    expect(target.at(-1)).toBe(299_999);
  });
});
