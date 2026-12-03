import { describe, expect, it } from "vitest";
import { extentOf } from "./extent";

describe("extentOf", () => {
  it("gives the least and greatest of the values", () => {
    expect(extentOf([3, -2, 7, 0])).toEqual({ least: -2, greatest: 7 });
  });

  it("gives Infinity and -Infinity for no values, as the empty Math.min and Math.max do", () => {
    expect(extentOf([])).toEqual({ least: Infinity, greatest: -Infinity });
  });

  it("measures more values than a call takes arguments", () => {
    const values = Array.from({ length: 300_000 }, (_, index) => index);
    expect(extentOf(values)).toEqual({ least: 0, greatest: 299_999 });
  });
});
