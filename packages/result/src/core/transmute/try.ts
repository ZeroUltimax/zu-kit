import type { Result } from "../../type.ts";
import { fail, succ } from "../factory.ts";

export function resulting<S, F = unknown>(fn: () => S): Result<S, F> {
  try {
    return succ(fn());
  } catch (e) {
    return fail(e as F);
  }
}

// This is the single core function that returns a closure; Transforming a function into another one is its whole purpose though, so it's acceptable.
export function resultify<A extends unknown[], R, F = unknown>(fn: (...args: A) => R): (...args: A) => Result<R, F> {
  return (...args) => resulting(() => fn(...args));
}
