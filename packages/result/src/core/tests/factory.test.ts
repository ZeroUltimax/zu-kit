import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { type Failure, fail, type Success, succ } from "zu-res";

describe("Result factories", () => {
  describe("Hard Results", () => {
    it("Creates a success", () => {
      const expected = { s: 1 };
      const actual = succ(1) satisfies Success<number>;

      assert.partialDeepStrictEqual(actual, expected);
    });

    it("Creates a failure", () => {
      const expected = { f: "1" };
      const actual = fail("1") satisfies Failure<string>;

      assert.partialDeepStrictEqual(actual, expected);
    });
  });
});
