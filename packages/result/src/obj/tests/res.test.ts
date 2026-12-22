import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { getOr } from "zu-res";
import { all, Fail, fail, fromResult, type Res, type Result, resultify, resulting, Succ, succ } from "zu-res/obj";

const res = <S, F>(s: S, f: F | null): Result<S, F> => (f != null ? fail(f) : succ(s));

describe("Obj Utilities", () => {
  describe("Res", () => {
    const r = fromResult(res<number, string>(1, null));

    // This is more a type test than a runtime test, it ensures that `Res` is actually compatible with the actual Succ and Fail methods.
    it("Has compatible callable methods without narrowing", () => {
      r.getChecked() satisfies number;
      r.getOr(null) satisfies number | null;
      r.getElse((f) => f.length) satisfies number;

      r.map((s) => `${s}`) satisfies Res<string, string>;
      r.mapFail((f) => f.length) satisfies Res<number, number>;
      r.mapOr((s) => s + 1, null) satisfies number | null;
      r.mapElse(
        (s) => s + 1,
        (f) => f.length,
      ) satisfies number;

      r.and(r) satisfies Res<number, string>;
      r.or(r) satisfies Res<number, string>;
      r.andThen((s) => new Succ(s + 1)) satisfies Res<number, string>;
      r.orElse((f) => new Fail(f.length)) satisfies Res<number, number>;

      r.awaited() satisfies Promise<Res<number, string>>;
      r.throwing() satisfies number;
      r.throwingAsync() satisfies Promise<number>;
      [...r] satisfies number[];
    });

    it("Narrows in both branches", () => {
      const actual = r.isSucc() ? r.get() : r.getFail();

      assert.equal(actual, 1);
    });

    it("Can be passed to core functions", () => {
      r satisfies Result<number, string>;

      const actual = getOr(r, null) satisfies number | null;

      assert.equal(actual, 1);
    });
  });

  describe("Factory", () => {
    describe("Hard Results", () => {
      it("Creates a success", () => {
        const expected = new Succ(1);
        const actual = succ(1) satisfies Succ<number>;
        assert.deepStrictEqual(actual, expected);
      });

      it("Creates a failure", () => {
        const expected = new Fail("1");
        const actual = fail("1") satisfies Fail<"1">;

        assert.deepStrictEqual(actual, expected);
      });
    });
  });
  describe("Transmute", () => {
    describe("convert", () => {
      it("Creates a success obj", () => {
        const r = succ<1>(1);
        const expected = new Succ<1>(1);
        const actual = fromResult(r) satisfies Succ<1>;
        assert.deepStrictEqual(actual, expected);
      });
      it("Creates a failure obj", () => {
        const r = fail<"1">("1");
        const expected = new Fail<"1">("1");
        const actual = fromResult(r) satisfies Fail<"1">;
        assert.deepStrictEqual(actual, expected);
      });
      it("Creates an unknown obj", () => {
        const r = res<number, string>(1, null);
        const expected = new Succ<number>(1);
        const actual = fromResult(r);

        // @ts-expect-error Cannot determine success or failure
        const _isSucc = actual satisfies Succ<number>;
        // @ts-expect-error Cannot determine success or failure
        const _isFail = actual satisfies Fail<string>;

        assert.deepStrictEqual(actual, expected);
      });
    });
    describe("array", () => {
      it("Collates an array of successes into a success", () => {
        const _0 = new Succ<0>(0);
        const _1 = new Succ<1>(1);
        const _2 = new Succ<2>(2);

        const expected = new Succ([0, 1, 2]);
        const actual = all([_0, _1, _2]) satisfies Succ<[0, 1, 2]>;

        assert.deepStrictEqual(actual, expected);
      });

      it("Returns the first failure in an array with a failure", () => {
        const _0 = new Succ<0>(0);
        const _1 = new Fail<"1">("1");
        const _2 = new Succ<2>(2);

        const expected = new Fail("1");
        const actual = all([_0, _1, _2]) satisfies Fail<"1">;

        assert.deepStrictEqual(actual, expected);
      });

      it("Handles an empty array", () => {
        const expected = new Succ([]);
        const actual = all([]) satisfies Succ<[]>;

        assert.deepStrictEqual(actual, expected);
      });
    });
    describe("resulting", () => {
      function add(a: 1, b: 2): 3 {
        return (a + b) as 3;
      }
      function throwMultiply(a: 4, b: 5): 6 {
        throw (a * b) as 20;
      }
      it("Wraps the return value in success", () => {
        const expected = new Succ(3);
        const actual = resulting(() => add(1, 2)) satisfies Res<3, unknown>;
        assert.deepStrictEqual(actual, expected);
      });

      it("Wraps the thrown error in failure", () => {
        const expected = new Fail(20);
        const actual = resulting(() => throwMultiply(4, 5)) satisfies Res<6, unknown>;
        assert.deepStrictEqual(actual, expected);
      });

      it("resultifies a successful function", () => {
        const tryAdd = resultify(add) satisfies (a: 1, b: 2) => Res<3, unknown>;
        const expected = new Succ(3);
        const actual = tryAdd(1, 2);
        assert.deepStrictEqual(actual, expected);
      });

      it("resultifies a throwing function", () => {
        const tryThrowMultiply = resultify(throwMultiply) satisfies (a: 4, b: 5) => Res<6, unknown>;
        const expected = new Fail(20);
        const actual = tryThrowMultiply(4, 5);
        assert.deepStrictEqual(actual, expected);
      });
    });
  });
});
