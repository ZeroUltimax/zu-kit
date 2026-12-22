import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { describe, it } from "node:test";

const require = createRequire(import.meta.url);

describe("CommonJS build", () => {
  for (const path of ["zu-res", "zu-res/fn", "zu-res/obj"]) {
    it(`Loads ${path} with require`, () => {
      assert.equal(typeof require(path).succ, "function");
    });
  }
});
